import type { TrackEntity } from '@entities/Track'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPlaybackTrack } from '@/views/Artist/model/useArtistPlayback.fixtures'

vi.mock('@/shared/utils/mediaUrl', () => ({
  getPlaylistCoverUrl: (cover: string | null) =>
    `playlist:${cover ?? 'fallback'}`,
  getTrackCoverUrl: (cover: string) => `track:${cover}`,
}))

import { getPlaylistCover, shuffleTracks } from './playlist.utils'

const trackWithCover = (id: string, cover: string | null): TrackEntity => ({
  ...createPlaybackTrack(id),
  cover,
})

const ids = (tracks: TrackEntity[]) => tracks.map((track) => track.id)

describe('getPlaylistCover', () => {
  it('prefers the playlist cover over the first track cover', () => {
    expect(
      getPlaylistCover('own.jpg', [trackWithCover('t1', 'first.jpg')]),
    ).toBe('playlist:own.jpg')
  })

  it('falls back to the first track cover when the playlist has none', () => {
    expect(
      getPlaylistCover(null, [
        trackWithCover('t1', 'first.jpg'),
        trackWithCover('t2', 'second.jpg'),
      ]),
    ).toBe('track:first.jpg')
  })

  it('uses the playlist placeholder when the first track has no cover', () => {
    expect(getPlaylistCover(undefined, [trackWithCover('t1', null)])).toBe(
      'playlist:fallback',
    )
  })

  it('uses the playlist placeholder for an empty playlist', () => {
    expect(getPlaylistCover('', [])).toBe('playlist:fallback')
  })
})

describe('shuffleTracks', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const tracks = () => ['a', 'b', 'c', 'd'].map(createPlaybackTrack)

  it('returns a new array and leaves the source untouched', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const source = tracks()

    const shuffled = shuffleTracks(source)

    expect(shuffled).not.toBe(source)
    expect(ids(source)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('swaps each position from the end with a random earlier one', () => {
    // random() = 0 always picks index 0: a Fisher-Yates rotation.
    vi.spyOn(Math, 'random').mockReturnValue(0)

    expect(ids(shuffleTracks(tracks()))).toEqual(['b', 'c', 'd', 'a'])
  })

  it('scales the random pick to the remaining positions', () => {
    // random() just below 1 always picks the current index: order is kept.
    vi.spyOn(Math, 'random').mockReturnValue(0.999)

    expect(ids(shuffleTracks(tracks()))).toEqual(['a', 'b', 'c', 'd'])
  })

  it('draws one random number per position except the first', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)

    shuffleTracks(tracks())

    expect(random).toHaveBeenCalledTimes(3)
  })

  it('follows the random picks position by position', () => {
    // index 3 -> floor(0.5*4)=2, index 2 -> floor(0.1*3)=0, index 1 -> floor(0.9*2)=1
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0.9)

    expect(ids(shuffleTracks(tracks()))).toEqual(['d', 'b', 'a', 'c'])
  })

  it('keeps every track exactly once', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.3)

    expect(ids(shuffleTracks(tracks())).sort()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('returns empty and single-track lists as they are', () => {
    const random = vi.spyOn(Math, 'random')
    const single = [createPlaybackTrack('only')]

    expect(shuffleTracks([])).toEqual([])
    expect(ids(shuffleTracks(single))).toEqual(['only'])
    expect(random).not.toHaveBeenCalled()
  })
})
