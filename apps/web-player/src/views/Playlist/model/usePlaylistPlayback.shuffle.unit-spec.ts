import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { TrackEntity } from '@/entities/Track'
import type { PlayerMock } from './usePlaylistPlayback.fixture'

const store = vi.hoisted(() => ({ player: {} as PlayerMock }))

vi.mock('@/entities/Player', () => ({
  selectMusicPlayer: (state: PlayerMock) => state,
  usePlayerStore: (select: (state: PlayerMock) => unknown) =>
    select(store.player),
}))
vi.mock('@/shared/api/feedback', () => ({ showApiSuccessToast: vi.fn() }))
vi.mock('@/shared/i18n', () => ({ useI18n: () => ({ tp: () => '' }) }))
// Deterministic "shuffle": reverse the order so the result is predictable.
vi.mock('@/views/Playlist/model/playlist.utils', () => ({
  shuffleTracks: (source: TrackEntity[]) => [...source].reverse(),
}))

import { usePlaylistPlayback } from './usePlaylistPlayback'
import { createPlayerMock, createTrack } from './usePlaylistPlayback.fixture'

const [a, b, c] = ['a', 'b', 'c'].map(createTrack)
const tracks = [a, b, c].filter((track): track is TrackEntity => !!track)

const shuffle = (playlistTracks = tracks) => {
  const { result } = renderHook(() =>
    usePlaylistPlayback({
      playlistId: 'p1',
      playlistTitle: 'Night Drive',
      tracks: playlistTracks,
    }),
  )
  act(() => result.current.handleShufflePlaylist())
}

describe('usePlaylistPlayback shuffle', () => {
  beforeEach(() => {
    store.player = createPlayerMock()
  })

  it('starts an inactive playlist shuffled from the first shuffled track', () => {
    store.player.currentPlaylistId = 'other'
    store.player.currentTrack = b ?? null

    shuffle()

    expect(store.player.setShuffleEnabled).toHaveBeenCalledWith(true)
    expect(store.player.playPlaylist).toHaveBeenCalledWith({
      currentPlaylistId: 'p1',
      currentPlaylistName: 'Night Drive',
      startTrack: c,
      startTrackIndex: 0,
      tracks: [c, b, a],
    })
  })

  it('keeps the current track first and shuffles the rest of an active playlist', () => {
    store.player.currentPlaylistId = 'p1'
    store.player.currentTrack = b ?? null

    shuffle()

    expect(store.player.setShuffleEnabled).toHaveBeenCalledWith(true)
    expect(store.player.playPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({ startTrack: b, tracks: [b, c, a] }),
    )
  })

  it('shuffles all tracks of an active playlist that has no current track', () => {
    store.player.currentPlaylistId = 'p1'

    shuffle()

    expect(store.player.playPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({ startTrack: c, tracks: [c, b, a] }),
    )
  })

  it('restores the original order when an active playlist is already shuffled', () => {
    store.player.currentPlaylistId = 'p1'
    store.player.isShuffled = true

    shuffle()

    expect(store.player.setShuffleEnabled).toHaveBeenCalledWith(false)
    expect(store.player.setShuffleEnabled).toHaveBeenCalledTimes(1)
    expect(store.player.setPlaylistTracks).toHaveBeenCalledWith(tracks)
    expect(store.player.playPlaylist).not.toHaveBeenCalled()
  })

  it('shuffles a new playlist even when another playlist is shuffled', () => {
    store.player.currentPlaylistId = 'other'
    store.player.isShuffled = true

    shuffle()

    expect(store.player.setPlaylistTracks).not.toHaveBeenCalled()
    expect(store.player.setShuffleEnabled).toHaveBeenCalledWith(true)
    expect(store.player.playPlaylist).toHaveBeenCalledTimes(1)
  })

  it('does nothing for an empty playlist', () => {
    store.player.currentPlaylistId = 'p1'
    store.player.isShuffled = true

    shuffle([])

    expect(store.player.setShuffleEnabled).not.toHaveBeenCalled()
    expect(store.player.setPlaylistTracks).not.toHaveBeenCalled()
    expect(store.player.playPlaylist).not.toHaveBeenCalled()
  })
})
