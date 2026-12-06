import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Track = { id: string }

const state = vi.hoisted(() => ({
  continuePlaylist: vi.fn(),
  currentPlaylistId: null as string | null,
  currentPlaylistName: null as string | null,
  currentTrack: null as Track | null,
  currentTrackIndex: -1,
  playlist: [] as Track[],
  queue: [] as unknown[],
  repeatMode: 'off',
}))
const settings = vi.hoisted(() => ({ autoplay: true }))
const load = vi.hoisted(() => vi.fn())

vi.mock('@entities/Player', async () => {
  const continuation = await vi.importActual<
    typeof import('@/entities/Player/model/continuation')
  >('@/entities/Player/model/continuation')
  const usePlayerStore = Object.assign(
    (select: (value: typeof state) => unknown) => select(state),
    { getState: () => state },
  )
  return { ...continuation, usePlayerStore }
})
vi.mock('@entities/Settings', () => ({
  selectAutoplay: (value: typeof settings) => value.autoplay,
  useSettingsStore: (select: (value: typeof settings) => unknown) =>
    select(settings),
}))
vi.mock('@/features/Radio/model/loadContinuationTracks', () => ({
  loadContinuationTracks: load,
}))
vi.mock('@/shared/hooks', () => ({
  useAuth: () => ({ isAuthenticated: true }),
}))

import { useContinuePlayback } from './useContinuePlayback'

const tracks = (...ids: string[]) => ids.map((id) => ({ id }))

/** Playing the second of three tracks: one left, so it is time to refill. */
const nearTheEnd = (currentPlaylistId: string) => {
  state.currentPlaylistId = currentPlaylistId
  state.currentPlaylistName = 'Current'
  state.playlist = tracks('a', 'b', 'c')
  state.currentTrack = { id: 'b' }
  state.currentTrackIndex = 1
}

describe('useContinuePlayback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    settings.autoplay = true
    state.queue = []
    state.repeatMode = 'off'
    load.mockResolvedValue(tracks('x'))
  })

  it('continues a playlist with autoplay seeded by the current track', async () => {
    nearTheEnd('p1')

    renderHook(() => useContinuePlayback())

    await waitFor(() => expect(state.continuePlaylist).toHaveBeenCalled())
    expect(load).toHaveBeenCalledWith({
      knownIds: new Set(['a', 'b', 'c']),
      report: true,
      seedTrackId: 'b',
      surface: 'AUTOPLAY',
    })
    expect(state.continuePlaylist).toHaveBeenCalledWith({
      currentPlaylistId: 'autoplay:b',
      currentPlaylistName: 'Autoplay · similar to what you played',
      tracks: tracks('x'),
    })
  })

  it('refills a station from its own seed and keeps its name', async () => {
    nearTheEnd('radio:seed')

    renderHook(() => useContinuePlayback())

    await waitFor(() => expect(state.continuePlaylist).toHaveBeenCalled())
    expect(load).toHaveBeenCalledWith(
      expect.objectContaining({ seedTrackId: 'seed', surface: 'RADIO' }),
    )
    expect(state.continuePlaylist).toHaveBeenCalledWith({
      currentPlaylistId: 'radio:seed',
      currentPlaylistName: 'Current',
      tracks: tracks('x'),
    })
  })

  it('keeps an autoplay list under its first seed', async () => {
    nearTheEnd('autoplay:first')

    renderHook(() => useContinuePlayback())

    await waitFor(() => expect(state.continuePlaylist).toHaveBeenCalled())
    expect(state.continuePlaylist).toHaveBeenCalledWith(
      expect.objectContaining({ currentPlaylistId: 'autoplay:first' }),
    )
  })

  it('leaves the list alone with autoplay off', () => {
    settings.autoplay = false
    nearTheEnd('p1')

    renderHook(() => useContinuePlayback())

    expect(load).not.toHaveBeenCalled()
  })

  it('adds nothing when the engine has nothing new, and asks once per position', async () => {
    load.mockResolvedValue([])
    nearTheEnd('p1')

    const { rerender } = renderHook(() => useContinuePlayback())
    rerender()

    await waitFor(() => expect(load).toHaveBeenCalledTimes(1))
    expect(state.continuePlaylist).not.toHaveBeenCalled()
  })

  it('stays quiet when the station cannot be loaded', async () => {
    load.mockRejectedValue(new Error('offline'))
    nearTheEnd('p1')

    renderHook(() => useContinuePlayback())

    await waitFor(() => expect(load).toHaveBeenCalled())
    expect(state.continuePlaylist).not.toHaveBeenCalled()
  })
})
