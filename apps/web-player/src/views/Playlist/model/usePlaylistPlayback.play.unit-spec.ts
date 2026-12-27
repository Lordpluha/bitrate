import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PlayerMock } from './usePlaylistPlayback.fixture'

const store = vi.hoisted(() => ({ player: {} as PlayerMock }))
const toast = vi.hoisted(() => vi.fn<(message: string) => void>())

vi.mock('@/entities/Player', () => ({
  selectMusicPlayer: (state: PlayerMock) => state,
  usePlayerStore: (select: (state: PlayerMock) => unknown) =>
    select(store.player),
}))
vi.mock('@/shared/api/feedback', () => ({ showApiSuccessToast: toast }))
vi.mock('@/shared/i18n', () => ({
  useI18n: () => ({
    tp: ({ count, key }: { count: number; key: string }) => `${key}:${count}`,
  }),
}))

import { usePlaylistPlayback } from './usePlaylistPlayback'
import { createPlayerMock, createTrack } from './usePlaylistPlayback.fixture'

const tracks = [createTrack('a'), createTrack('b'), createTrack('c')]

const render = (playlistTracks = tracks) =>
  renderHook(() =>
    usePlaylistPlayback({
      playlistId: 'p1',
      playlistTitle: 'Night Drive',
      tracks: playlistTracks,
    }),
  ).result.current

describe('usePlaylistPlayback playback', () => {
  beforeEach(() => {
    store.player = createPlayerMock()
    toast.mockReset()
  })

  it('reports an inactive playlist as neither active, playing nor shuffled', () => {
    store.player.currentPlaylistId = 'other'
    store.player.isPlaying = true
    store.player.isShuffled = true

    const playback = render()

    expect(playback.isActive).toBe(false)
    expect(playback.isPlaying).toBe(false)
    expect(playback.isShuffled).toBe(false)
    expect(playback.currentTrackId).toBeUndefined()
  })

  it('reflects the player state when this playlist is active', () => {
    store.player.currentPlaylistId = 'p1'
    store.player.currentTrack = tracks[1] ?? null
    store.player.isPlaying = true
    store.player.isShuffled = true

    const playback = render()

    expect(playback.isActive).toBe(true)
    expect(playback.isPlaying).toBe(true)
    expect(playback.isShuffled).toBe(true)
    expect(playback.currentTrackId).toBe('b')
  })

  it('does not report playing or shuffled for an active but paused, ordered playlist', () => {
    store.player.currentPlaylistId = 'p1'

    const playback = render()

    expect(playback.isPlaying).toBe(false)
    expect(playback.isShuffled).toBe(false)
  })

  it('starts the playlist from its first track when it is not active', () => {
    const playback = render()
    act(() => playback.handlePlayPlaylist())

    expect(store.player.togglePlay).not.toHaveBeenCalled()
    expect(store.player.playPlaylist).toHaveBeenCalledWith({
      currentPlaylistId: 'p1',
      currentPlaylistName: 'Night Drive',
      startTrack: tracks[0],
      startTrackIndex: 0,
      tracks,
    })
  })

  it('toggles playback instead of restarting an active playlist', () => {
    store.player.currentPlaylistId = 'p1'

    const playback = render()
    act(() => playback.handlePlayPlaylist())

    expect(store.player.togglePlay).toHaveBeenCalledTimes(1)
    expect(store.player.playPlaylist).not.toHaveBeenCalled()
  })

  it('does nothing on play for an empty playlist', () => {
    store.player.currentPlaylistId = 'p1'

    const playback = render([])
    act(() => playback.handlePlayPlaylist())

    expect(store.player.togglePlay).not.toHaveBeenCalled()
    expect(store.player.playPlaylist).not.toHaveBeenCalled()
  })

  it('plays a chosen track at its index within the playlist', () => {
    const chosen = tracks[2]
    if (!chosen) throw new Error('missing fixture track')

    const playback = render()
    act(() => playback.playTrack(chosen, 2))

    expect(store.player.playPlaylist).toHaveBeenCalledWith({
      currentPlaylistId: 'p1',
      currentPlaylistName: 'Night Drive',
      startTrack: chosen,
      startTrackIndex: 2,
      tracks,
    })
  })

  it('queues every track and announces how many were added', () => {
    const playback = render()
    act(() => playback.handleAddToQueue())

    expect(store.player.addToQueue.mock.calls).toEqual([
      [tracks[0]],
      [tracks[1]],
      [tracks[2]],
    ])
    expect(toast).toHaveBeenCalledWith('queue.addedTracks:3')
  })

  it('neither queues nor announces anything for an empty playlist', () => {
    const playback = render([])
    act(() => playback.handleAddToQueue())

    expect(store.player.addToQueue).not.toHaveBeenCalled()
    expect(toast).not.toHaveBeenCalled()
  })
})
