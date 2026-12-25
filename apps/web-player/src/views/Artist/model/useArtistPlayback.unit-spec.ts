import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
const tracks = [a, b, c]

const render = (input: Partial<UseArtistPlaybackInput> = {}) =>
  renderHook((props: UseArtistPlaybackInput) => useArtistPlayback(props), {
    initialProps: {
      artistId: 'artist-1',
      artistName: 'Nova',
      tracks,
      ...input,
    },
  })

describe('useArtistPlayback', () => {
  beforeEach(resetFakePlayer)

  it('starts the artist playlist from the first track when another one plays', () => {
    fakePlayer.currentPlaylistId = 'album:other'
    const { result } = render()

    act(() => result.current.handleTogglePlay())

    expect(fakePlayer.togglePlay).not.toHaveBeenCalled()
    expect(lastPlayCall()).toEqual({
      currentPlaylistId: 'artist:artist-1',
      currentPlaylistName: 'Nova',
      startTrack: a,
      startTrackIndex: 0,
      tracks,
    })
  })

  it('plays the popular tracks first when they are loaded', () => {
    const { result } = render({ popularTracks: [c, a] })

    act(() => result.current.handleTogglePlay())

    expect(playedIds()).toEqual(['c', 'a'])
  })

  it('falls back to all tracks while the popular list is empty', () => {
    const { result } = render({ popularTracks: [] })

    act(() => result.current.handleTogglePlay())

    expect(playedIds()).toEqual(['a', 'b', 'c'])
  })

  it('plays nothing when the artist has no tracks', () => {
    const { result } = render({ tracks: [] })

    act(() => result.current.handleTogglePlay())

    expect(fakePlayer.playPlaylist).not.toHaveBeenCalled()
  })

  it('toggles playback instead of restarting when the artist already plays', () => {
    fakePlayer.currentPlaylistId = 'artist:artist-1'
    fakePlayer.isPlaying = true
    const { result } = render()

    act(() => result.current.handleTogglePlay())

    expect(fakePlayer.togglePlay).toHaveBeenCalledOnce()
    expect(fakePlayer.playPlaylist).not.toHaveBeenCalled()
  })

  it.each([
    { playlist: 'artist:artist-1', playing: true, active: true, shown: true },
    { playlist: 'artist:artist-1', playing: false, active: true, shown: false },
    { playlist: 'artist:other', playing: true, active: false, shown: false },
    { playlist: null, playing: false, active: false, shown: false },
  ])(
    'reports playlist $playlist playing=$playing as active=$active playing=$shown',
    ({ playlist, playing, active, shown }) => {
      fakePlayer.currentPlaylistId = playlist
      fakePlayer.isPlaying = playing

      const { result } = render()

      expect(result.current.isContextActive).toBe(active)
      expect(result.current.isPlaying).toBe(shown)
    },
  )

  it('plays a picked track from its position in all tracks', () => {
    const { result } = render({ popularTracks: [c, b] })

    act(() => result.current.handlePlayTrack(c))

    expect(lastPlayCall()).toMatchObject({ startTrack: c, startTrackIndex: 2 })
    expect(playedIds()).toEqual(['a', 'b', 'c'])
  })

  it('plays a picked popular track from its position in the popular list', () => {
    const { result } = render({ popularTracks: [b, a, c] })

    act(() => result.current.handlePlayPopular(c))

    expect(lastPlayCall()).toMatchObject({ startTrack: c, startTrackIndex: 2 })
    expect(playedIds()).toEqual(['b', 'a', 'c'])
  })

  it('starts from the top when a picked track is not in the list', () => {
    const { result } = render({ popularTracks: [b, c] })
    const stray = createPlaybackTrack('stray')

    act(() => result.current.handlePlayTrack(stray))
    expect(lastPlayCall()).toMatchObject({ startTrack: a, startTrackIndex: 0 })

    act(() => result.current.handlePlayPopular(stray))
    expect(lastPlayCall()).toMatchObject({ startTrack: b, startTrackIndex: 0 })
  })
})
