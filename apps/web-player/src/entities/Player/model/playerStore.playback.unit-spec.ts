import { beforeEach, describe, expect, it } from 'vitest'
import { first, second, third } from './__tests__/playerTracks.fixtures'
import { usePlayerStore } from './playerStore'

const store = () => usePlayerStore.getState()

describe('player store playback actions', () => {
  beforeEach(() => {
    store().reset()
  })

  it('play points the cursor at the track within the current playlist', () => {
    store().setPlaylistTracks([first, second, third])
    store().play(second)

    expect(store().currentTrackIndex).toBe(1)
    expect(store().playbackSequence).toBe(1)
  })

  it('play leaves the cursor at -1 for a track outside the playlist', () => {
    store().setPlaylistTracks([first, second])
    store().play(third)

    expect(store().currentTrackIndex).toBe(-1)
  })

  it('playPlaylist finds the start track when no index is given', () => {
    const long = { ...second, duration: 180 }

    store().playPlaylist({
      currentPlaylistId: 'playlist-1',
      currentPlaylistName: 'Playlist',
      startTrack: long,
      tracks: [first, long, third],
    })

    expect(store()).toMatchObject({
      currentTrack: long,
      currentTrackIndex: 1,
      duration: 180,
      isPlaying: true,
      playbackSequence: 1,
    })
  })

  it('playPlaylist falls back to index 0 when the start track is missing', () => {
    store().playPlaylist({
      currentPlaylistId: 'playlist-1',
      currentPlaylistName: 'Playlist',
      startTrack: third,
      tracks: [first, second],
    })

    expect(store().currentTrackIndex).toBe(0)
  })

  it('togglePlay flips the playing flag both ways', () => {
    store().togglePlay()
    expect(store().isPlaying).toBe(true)

    store().togglePlay()
    expect(store().isPlaying).toBe(false)
  })

  it('setDuration stores the duration', () => {
    store().setDuration(42)

    expect(store().duration).toBe(42)
  })

  it('setPlaybackTime derives progress as a percentage of a known duration', () => {
    store().setPlaybackTime({ currentTime: 50, duration: 200 })

    expect(store()).toMatchObject({ currentTime: 50, progress: 25 })
  })

  it.each([0, -10, Number.POSITIVE_INFINITY, Number.NaN])(
    'setPlaybackTime keeps progress when the duration is %s',
    (duration) => {
      store().setPlaybackTime({ currentTime: 50, duration: 200 })
      store().setPlaybackTime({ currentTime: 70, duration })

      expect(store()).toMatchObject({ currentTime: 70, progress: 25 })
    },
  )

  it('setPlaylistTracks keeps the cursor at -1 when nothing is playing', () => {
    store().setPlaylistTracks([first, second])

    expect(store().currentTrackIndex).toBe(-1)
  })

  it('stores the playlist name and shuffle flag', () => {
    store().setCurrentPlaylistName('Road trip')
    store().setShuffleEnabled(true)

    expect(store()).toMatchObject({
      currentPlaylistName: 'Road trip',
      isShuffled: true,
    })
  })

  it('ignores track end and navigation when nothing is playing', () => {
    const before = store()

    expect(() => store().advanceOnTrackEnd()).not.toThrow()
    expect(() => store().changeTrack('next')).not.toThrow()
    expect(store()).toBe(before)
  })
})
