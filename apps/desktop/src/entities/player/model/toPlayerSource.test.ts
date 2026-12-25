import { describe, expect, it } from 'vitest'
import { toPlayerSource } from './toPlayerSource'
import type { PlayerTrack } from './types'

const track = (duration: number): PlayerTrack => ({
  id: 't1',
  title: 'Track',
  artists: [],
  coverUrl: null,
  duration,
  albumId: null,
})

describe('toPlayerSource', () => {
  it('describes one play of a track', () => {
    expect(toPlayerSource('k1', track(180))).toEqual({ key: 'k1', trackId: 't1', duration: 180 })
  })

  it('leaves the duration to the element when the track has none', () => {
    expect(toPlayerSource('k1', track(0))).toEqual({
      key: 'k1',
      trackId: 't1',
      duration: undefined,
    })
  })

  it('has no source without a key', () => {
    expect(toPlayerSource(null, track(180))).toBeNull()
  })

  it('has no source without a track', () => {
    expect(toPlayerSource('k1', null)).toBeNull()
  })
})
