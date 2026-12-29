import type { BitratePlayerElement } from '@bitrate/player/contract'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { playKey } from '../model/playKey'
import type { PlayerTrack } from '../model/types'
import { usePlayerStore } from '../model/usePlayerStore'
import { useSyncPlayerElement } from './useSyncPlayerElement'

type ProbeProps = { element: BitratePlayerElement | null }

const Probe = ({ element }: ProbeProps) => {
  useSyncPlayerElement(element)
  return null
}

const track = (id: string, overrides: Partial<PlayerTrack> = {}): PlayerTrack => ({
  id,
  title: `Title ${id}`,
  artists: [
    { id: 'r1', name: 'Ann', username: null },
    { id: 'r2', name: 'Bo', username: 'bo' },
  ],
  coverUrl: `https://cdn.test/${id}.jpg`,
  duration: 200,
  albumId: null,
  ...overrides,
})

const initial = usePlayerStore.getState()
const state = () => usePlayerStore.getState()
const makeElement = (): BitratePlayerElement => document.createElement('bitrate-player')
const context = { kind: 'album', id: 'al', name: 'Album' } as const

let root: Root | undefined

const render = (element: BitratePlayerElement | null) => {
  root ??= createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe, { element })))
}

const play = (tracks: PlayerTrack[]) =>
  act(() => state().playTracks({ tracks, startIndex: 0, context }))

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  usePlayerStore.setState(initial, true)
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
})

describe('useSyncPlayerElement', () => {
  it('does nothing without an element', () => {
    play([track('a'), track('b')])
    expect(() => render(null)).not.toThrow()
  })

  it('clears the metadata and source while the queue is empty', () => {
    const element = makeElement()
    render(element)
    expect(element.trackTitle).toBe('')
    expect(element.artist).toBe('')
    expect(element.coverUrl).toBe('')
    expect(element.source).toBeNull()
    expect(element.next).toBeNull()
  })

  it('shows the current track and plays it', () => {
    play([track('a'), track('b')])
    const element = makeElement()
    render(element)
    expect(element.trackTitle).toBe('Title a')
    expect(element.artist).toBe('Ann, Bo')
    expect(element.coverUrl).toBe('https://cdn.test/a.jpg')
    expect(element.source).toEqual({ key: playKey(1, 'a'), trackId: 'a', duration: 200 })
  })

  it('uses no cover for a track without one', () => {
    play([track('a', { coverUrl: null })])
    const element = makeElement()
    render(element)
    expect(element.coverUrl).toBe('')
  })

  it('prefetches the track that plays next', () => {
    play([track('a'), track('b')])
    const element = makeElement()
    render(element)
    expect(element.next).toEqual({ key: playKey(2, 'b'), trackId: 'b', duration: 200 })
  })

  it('passes the shuffle and repeat modes', () => {
    act(() => usePlayerStore.setState({ shuffle: true, repeat: 'one' }))
    const element = makeElement()
    render(element)
    expect(element.isShuffled).toBe(true)
    expect(element.repeatMode).toBe('one')
  })

  it('syncs an element that arrives after mount', () => {
    play([track('a'), track('b')])
    act(() => usePlayerStore.setState({ shuffle: true, repeat: 'all' }))
    render(null)
    const element = makeElement()
    render(element)
    expect(element.trackTitle).toBe('Title a')
    expect(element.next).toEqual({ key: playKey(2, 'b'), trackId: 'b', duration: 200 })
    expect(element.isShuffled).toBe(true)
    expect(element.repeatMode).toBe('all')
  })

  it('follows the queue and modes as they change', () => {
    const element = makeElement()
    render(element)
    play([track('a'), track('b'), track('c')])
    expect(element.trackTitle).toBe('Title a')
    act(() => state().next())
    expect(element.source).toEqual({ key: playKey(2, 'b'), trackId: 'b', duration: 200 })
    expect(element.next).toEqual({ key: playKey(3, 'c'), trackId: 'c', duration: 200 })
    act(() => state().cycleRepeat())
    expect(element.repeatMode).toBe('all')
    act(() => usePlayerStore.setState({ shuffle: true }))
    expect(element.isShuffled).toBe(true)
  })
})
