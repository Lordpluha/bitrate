import { describe, expect, it } from 'vitest'
import { selectCurrentTrack, selectNextTrack, selectUpNext } from './selectors'
import type { PlayerTrack } from './types'
import { type PlayerState, usePlayerStore } from './usePlayerStore'

const track = (id: string): PlayerTrack => ({
  id,
  title: `Track ${id}`,
  artists: [],
  coverUrl: null,
  duration: 180,
  albumId: null,
})

const a = track('a')
const b = track('b')
const c = track('c')

const queue = (overrides: Partial<PlayerState>): PlayerState => ({
  ...usePlayerStore.getState(),
  tracks: [a, b, c],
  order: [0, 1, 2],
  position: 0,
  repeat: 'off',
  ...overrides,
})

describe('selectCurrentTrack', () => {
  it('has no current track when the play order is empty', () => {
    expect(selectCurrentTrack(queue({ tracks: [a, b], order: [] }))).toBeNull()
  })
})

describe('selectNextTrack', () => {
  it('is the following track in play order', () => {
    expect(selectNextTrack(queue({ position: 1 }))?.id).toBe('c')
  })

  it('is the current track again when repeating one', () => {
    expect(selectNextTrack(queue({ position: 1, repeat: 'one' }))?.id).toBe('b')
  })

  it('is nothing when repeating one in an empty play order', () => {
    expect(selectNextTrack(queue({ tracks: [a, b], order: [], repeat: 'one' }))).toBeNull()
  })

  it('wraps to the first track at the end of a repeating queue', () => {
    expect(selectNextTrack(queue({ position: 2, repeat: 'all' }))?.id).toBe('a')
  })

  it('is nothing at the end of a non-repeating queue', () => {
    expect(selectNextTrack(queue({ position: 2, repeat: 'off' }))).toBeNull()
  })
})

describe('selectUpNext', () => {
  it('skips order slots that point at no track', () => {
    expect(selectUpNext(queue({ tracks: [a], order: [0, 5] }))).toEqual([])
  })
})
