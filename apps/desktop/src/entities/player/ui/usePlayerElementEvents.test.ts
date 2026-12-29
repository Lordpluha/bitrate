import type { BitratePlayerElement } from '@bitrate/player/contract'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { selectCurrentTrack } from '../model/selectors'
import type { PlayerTrack } from '../model/types'
import { usePlayerStore } from '../model/usePlayerStore'
import { usePlayerElementEvents } from './usePlayerElementEvents'

type ProbeProps = { element: BitratePlayerElement | null }

const Probe = ({ element }: ProbeProps) => {
  usePlayerElementEvents(element)
  return null
}

const track = (id: string): PlayerTrack => ({
  id,
  title: id,
  artists: [],
  coverUrl: null,
  duration: 120,
  albumId: null,
})

const initial = usePlayerStore.getState()
const state = () => usePlayerStore.getState()
const makeElement = (): BitratePlayerElement => document.createElement('bitrate-player')

let root: Root | undefined

const render = (element: BitratePlayerElement | null) => {
  root ??= createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe, { element })))
}

const unmount = () => {
  act(() => root?.unmount())
  root = undefined
}

const emitState = (element: BitratePlayerElement, status: string) =>
  act(() => {
    element.dispatchEvent(new CustomEvent('statechange', { detail: { status } }))
  })

const emitEnded = (element: BitratePlayerElement) =>
  act(() => {
    element.dispatchEvent(new Event('ended'))
  })

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  usePlayerStore.setState(initial, true)
  state().playTracks({
    tracks: [track('a'), track('b'), track('c')],
    startIndex: 0,
    context: { kind: 'album', id: 'al', name: 'Album' },
  })
})

afterEach(unmount)

describe('usePlayerElementEvents', () => {
  it('reports the element status to the store', () => {
    const element = makeElement()
    render(element)
    emitState(element, 'playing')
    expect(state().status).toBe('playing')
  })

  it('moves the queue on when the track ends', () => {
    const element = makeElement()
    render(element)
    emitEnded(element)
    expect(selectCurrentTrack(state())?.id).toBe('b')
  })

  it('does nothing without an element', () => {
    expect(() => render(null)).not.toThrow()
    expect(state().status).toBe('loading')
  })

  it('attaches once an element arrives after mount', () => {
    render(null)
    const element = makeElement()
    render(element)
    emitState(element, 'paused')
    emitEnded(element)
    expect(state().status).toBe('paused')
    expect(selectCurrentTrack(state())?.id).toBe('b')
  })

  it('stops listening to the status after unmount', () => {
    const element = makeElement()
    render(element)
    unmount()
    emitState(element, 'error')
    expect(state().status).toBe('loading')
  })

  it('stops moving the queue after unmount', () => {
    const element = makeElement()
    render(element)
    unmount()
    emitEnded(element)
    expect(selectCurrentTrack(state())?.id).toBe('a')
  })

  it('leaves the previous element once it is replaced', () => {
    const first = makeElement()
    render(first)
    render(makeElement())
    emitState(first, 'error')
    emitEnded(first)
    expect(state().status).toBe('loading')
    expect(selectCurrentTrack(state())?.id).toBe('a')
  })
})
