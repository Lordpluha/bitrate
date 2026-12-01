import { beforeEach, describe, expect, it } from 'vitest'
import { selectCurrentKey, selectCurrentTrack, selectNextKey, selectUpNext } from './selectors'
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

beforeEach(() => {
  usePlayerStore.setState(initial, true)
})

const state = () => usePlayerStore.getState()

describe('usePlayerStore', () => {
  it('starts a queue at the chosen track', () => {
    state().playTracks({ tracks: [track('a'), track('b'), track('c')], startIndex: 1, context })
    expect(selectCurrentTrack(state())?.id).toBe('b')
    expect(selectUpNext(state()).map(({ id }) => id)).toEqual(['c'])
  })

  it('gives the next play the key the current one gets after advancing', () => {
    state().playTracks({ tracks: [track('a'), track('b')], startIndex: 0, context })
    const nextKey = selectNextKey(state())
    state().next()
    expect(selectCurrentKey(state())).toBe(nextKey)
  })

  it('pauses at the end of a non-repeating queue', () => {
    state().playTracks({ tracks: [track('a')], startIndex: 0, context })
    state().trackEnded()
    expect(state().status).toBe('paused')
    expect(selectCurrentTrack(state())?.id).toBe('a')
  })

  it('keeps the current track first when shuffle turns on and back in place when off', () => {
    state().playTracks({ tracks: [track('a'), track('b'), track('c')], startIndex: 2, context })
    state().toggleShuffle()
    expect(selectCurrentTrack(state())?.id).toBe('c')
    expect(state().position).toBe(0)
    state().toggleShuffle()
    expect(selectCurrentTrack(state())?.id).toBe('c')
    expect(state().position).toBe(2)
  })

  it('queues a track right after the current one with playNext', () => {
    state().playTracks({ tracks: [track('a'), track('b')], startIndex: 0, context })
    state().playNext(track('x'))
    expect(selectUpNext(state()).map(({ id }) => id)).toEqual(['x', 'b'])
  })

  it('removes an upcoming track without moving the current one', () => {
    state().playTracks({ tracks: [track('a'), track('b'), track('c')], startIndex: 1, context })
    state().removeAt(0)
    expect(selectCurrentTrack(state())?.id).toBe('b')
    expect(state().position).toBe(0)
    state().removeAt(0)
    expect(selectCurrentTrack(state())?.id).toBe('b')
  })

  it('clears what comes next without stopping the current track', () => {
    state().playTracks({ tracks: [track('a'), track('b'), track('c')], startIndex: 1, context })
    const keyBefore = selectCurrentKey(state())
    state().clearUpNext()
    expect(selectCurrentTrack(state())?.id).toBe('b')
    expect(selectUpNext(state())).toEqual([])
    expect(selectCurrentKey(state())).toBe(keyBefore)
  })

  it('skips to an upcoming slot as a new play, keeping the rest of the queue', () => {
    state().playTracks({ tracks: [track('a'), track('b'), track('c')], startIndex: 0, context })
    const sequenceBefore = state().sequence
    state().skipTo(2)
    expect(selectCurrentTrack(state())?.id).toBe('c')
    expect(state().sequence).toBe(sequenceBefore + 1)
    expect(state().order).toEqual([0, 1, 2])
  })

  it('ignores a slot outside the queue', () => {
    state().playTracks({ tracks: [track('a'), track('b')], startIndex: 0, context })
    state().skipTo(5)
    expect(selectCurrentTrack(state())?.id).toBe('a')
  })

  it('cycles repeat off → all → one → off', () => {
    state().cycleRepeat()
    expect(state().repeat).toBe('all')
    state().cycleRepeat()
    expect(state().repeat).toBe('one')
    state().cycleRepeat()
    expect(state().repeat).toBe('off')
  })
})
