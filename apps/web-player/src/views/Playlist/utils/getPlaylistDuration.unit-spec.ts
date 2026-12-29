import type { TrackEntity } from '@entities/Track'
import { describe, expect, it } from 'vitest'
import { createPlaybackTrack } from '@/views/Artist/model/useArtistPlayback.fixtures'
import { getPlaylistDuration } from './getPlaylistDuration'

const trackLasting = (
  id: string,
  duration: TrackEntity['duration'],
): TrackEntity => ({ ...createPlaybackTrack(id), duration })

describe('getPlaylistDuration', () => {
  it('sums the durations of every track', () => {
    expect(
      getPlaylistDuration([trackLasting('a', 120), trackLasting('b', 95)]),
    ).toBe(215)
  })

  it('counts a track without a duration as zero', () => {
    expect(
      getPlaylistDuration([trackLasting('a', 120), trackLasting('b', null)]),
    ).toBe(120)
  })

  it('is zero for an empty playlist', () => {
    expect(getPlaylistDuration([])).toBe(0)
  })

  it('is zero when the tracks are not loaded', () => {
    expect(getPlaylistDuration(undefined)).toBe(0)
    expect(getPlaylistDuration()).toBe(0)
  })
})
