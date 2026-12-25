import { beforeEach, describe, expect, it } from 'vitest'
import { selectCurrentTrack, selectUpNext } from './selectors'
import type { PlayerTrack } from './types'
import { usePlayerStore } from './usePlayerStore'

const track = (id: string): PlayerTrack => ({
  id,
  title: `Track ${id}`,
  artists: [],
  coverUrl: null,
  duration: 180,
  albumId: null,
})

const context = { kind: 'album', id: 'a1', name: 'Album' } as const
const initial = usePlayerStore.getState()
const abc = () => [track('a'), track('b'), track('c')]

beforeEach(() => {
  usePlayerStore.setState(initial, true)
})

const state = () => usePlayerStore.getState()
const upNextIds = () => selectUpNext(state()).map(({ id }) => id)

describe('usePlayerStore queue edits', () => {
  it('starts with an empty queue', () => {
    expect(state().tracks).toEqual([])
    expect(state().order).toEqual([])
    expect(selectCurrentTrack(state())).toBeNull()
  })

  it('counts each new play', () => {
    const before = state().sequence
    state().playTracks({ tracks: abc(), startIndex: 0, context })
    expect(state().sequence).toBe(before + 1)
  })

  it('goes back to the previous track', () => {
    state().playTracks({ tracks: abc(), startIndex: 2, context })
    state().previous()
    expect(selectCurrentTrack(state())?.id).toBe('b')
  })

  it('turns shuffle off again', () => {
    state().playTracks({ tracks: abc(), startIndex: 0, context })
    state().toggleShuffle()
    expect(state().shuffle).toBe(true)
    state().toggleShuffle()
    expect(state().shuffle).toBe(false)
  })

  it('adds a track to the end of the queue', () => {
    state().playTracks({ tracks: [track('a'), track('b')], startIndex: 0, context })
    state().addToQueue(track('x'))
    expect(upNextIds()).toEqual(['b', 'x'])
  })

  it('queues a track right after a current one deeper in the queue', () => {
    state().playTracks({ tracks: [...abc(), track('d')], startIndex: 2, context })
    state().playNext(track('x'))
    expect(selectCurrentTrack(state())?.id).toBe('c')
    expect(upNextIds()).toEqual(['x', 'd'])
  })

  it('removes a later track without moving the current one', () => {
    state().playTracks({ tracks: abc(), startIndex: 0, context })
    state().removeAt(2)
    expect(selectCurrentTrack(state())?.id).toBe('a')
    expect(upNextIds()).toEqual(['b'])
  })

  it('skips back to the first slot', () => {
    state().playTracks({ tracks: abc(), startIndex: 1, context })
    state().skipTo(0)
    expect(selectCurrentTrack(state())?.id).toBe('a')
  })

  it('ignores slots just outside either end of the queue', () => {
    state().playTracks({ tracks: [track('a'), track('b')], startIndex: 0, context })
    const sequence = state().sequence
    state().skipTo(-1)
    state().skipTo(2)
    expect(selectCurrentTrack(state())?.id).toBe('a')
    expect(state().sequence).toBe(sequence)
  })

  it('records the playback status', () => {
    state().setStatus('playing')
    expect(state().status).toBe('playing')
  })

  it('saves the queue and modes but not the status', () => {
    state().playTracks({ tracks: [track('a')], startIndex: 0, context })
    state().setStatus('playing')
    const saved: { state: Record<string, unknown> } = JSON.parse(
      localStorage.getItem('bitrate-player') ?? '{"state":{}}',
    )
    expect(saved.state).toEqual({
      tracks: [track('a')],
      order: [0],
      position: 0,
      context,
      repeat: 'off',
      shuffle: false,
      sequence: state().sequence,
    })
  })
})
