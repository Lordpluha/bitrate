import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createPlaybackTrack,
  fakePlayer,
  lastPlayCall,
  playedIds,
  resetFakePlayer,
} from './useArtistPlayback.fixtures'

vi.mock(
  '@entities/Player',
  async () => (await import('./useArtistPlayback.fixtures')).playerModuleMock,
)

import {
  type UseArtistPlaybackInput,
  useArtistPlayback,
} from './useArtistPlayback'

const a = createPlaybackTrack('a')
const b = createPlaybackTrack('b')
const c = createPlaybackTrack('c')
const d = createPlaybackTrack('d')
const tracks = [a, b, c, d]

const base: UseArtistPlaybackInput = {
  artistId: 'artist-1',
  artistName: 'Nova',
  tracks,
}

const render = (input: Partial<UseArtistPlaybackInput> = {}) =>
  renderHook((props: UseArtistPlaybackInput) => useArtistPlayback(props), {
    initialProps: { ...base, ...input },
  })

describe('useArtistPlayback shuffle', () => {
  beforeEach(resetFakePlayer)
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('turns shuffle on and plays a shuffled copy from its first track', () => {
    /* 0.99 keeps the last track in place, the two zeros swap with the head */
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValue(0.99)
    const { result } = render()

    act(() => result.current.handleShuffle())

    expect(fakePlayer.setShuffleEnabled).toHaveBeenCalledWith(true)
    expect(playedIds()).toEqual(['b', 'c', 'a', 'd'])
    expect(lastPlayCall()).toMatchObject({
      currentPlaylistId: 'artist:artist-1',
      startTrack: b,
      startTrackIndex: 0,
    })
    expect(tracks.map((track) => track.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('picks the swap position from the whole remaining range', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const { result } = render()

    act(() => result.current.handleShuffle())

    /* index 3 swaps with 2, index 2 with 1, index 1 stays */
    expect(playedIds()).toEqual(['a', 'd', 'b', 'c'])
  })

  it('does nothing when the artist has no tracks', () => {
    const { result } = render({ tracks: [] })

    act(() => result.current.handleShuffle())

    expect(fakePlayer.setShuffleEnabled).not.toHaveBeenCalled()
    expect(fakePlayer.playPlaylist).not.toHaveBeenCalled()
  })
})

describe('useArtistPlayback after the props change', () => {
  beforeEach(resetFakePlayer)
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('plays the new artist under its own id and name', () => {
    const { result, rerender } = render()
    rerender({ artistId: 'artist-2', artistName: 'Echo', tracks: [c, d] })

    act(() => result.current.handleTogglePlay())

    expect(lastPlayCall()).toMatchObject({
      currentPlaylistId: 'artist:artist-2',
      currentPlaylistName: 'Echo',
    })
    expect(playedIds()).toEqual(['c', 'd'])
  })

  it('toggles once the store switches to this artist', () => {
    const { result, rerender } = render()
    fakePlayer.currentPlaylistId = 'artist:artist-1'
    rerender(base)

    act(() => result.current.handleTogglePlay())

    expect(fakePlayer.togglePlay).toHaveBeenCalledOnce()
    expect(fakePlayer.playPlaylist).not.toHaveBeenCalled()
  })

  it('shuffles and picks from the latest track lists', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    const { result, rerender } = render({ tracks: [], popularTracks: [] })
    rerender({ ...base, tracks: [c, d], popularTracks: [d, c] })

    act(() => result.current.handleShuffle())
    expect(playedIds()).toEqual(['c', 'd'])

    act(() => result.current.handlePlayTrack(d))
    expect(lastPlayCall()).toMatchObject({ startTrack: d, startTrackIndex: 1 })

    act(() => result.current.handlePlayPopular(c))
    expect(lastPlayCall()).toMatchObject({ startTrack: c, startTrackIndex: 1 })
  })
})
