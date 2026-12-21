import { beforeEach, describe, expect, it } from 'vitest'
import { first, second } from './__tests__/playerTracks.fixtures'
import { usePlayerStore } from './playerStore'

const store = () => usePlayerStore.getState()

describe('restorePlayerSession', () => {
  beforeEach(() => {
    store().reset()
  })

  it('fills an empty session with defaults and keeps listener preferences', () => {
    store().setShuffleEnabled(true)
    store().setRepeatMode('all')
    store().setVolume(0.8)

    store().restorePlayerSession({})

    expect(store()).toMatchObject({
      currentPlaylistId: null,
      currentPlaylistName: null,
      currentTrackIndex: -1,
      duration: 0,
      isPlaying: false,
      isShuffled: true,
      playbackSequence: 1,
      playlist: [],
      progress: 0,
      queue: [],
      repeatMode: 'all',
      volume: 0.8,
    })
  })

  it('restores the stored values of a session', () => {
    store().restorePlayerSession({
      currentPlaylistId: 'playlist-1',
      currentPlaylistName: 'Playlist',
      currentTrack: first,
      currentTrackIndex: 1,
      duration: 30,
      isShuffled: true,
      playbackSequence: 7,
      progress: 40,
      repeatMode: 'one',
      volume: 0.3,
    })

    expect(store()).toMatchObject({
      currentPlaylistId: 'playlist-1',
      currentPlaylistName: 'Playlist',
      currentTrackIndex: 1,
      duration: 30,
      isShuffled: true,
      playbackSequence: 7,
      progress: 40,
      repeatMode: 'one',
      volume: 0.3,
    })
  })

  it('takes the duration from the restored track when none was stored', () => {
    store().restorePlayerSession({ currentTrack: { ...second, duration: 180 } })

    expect(store().duration).toBe(180)
  })
})
