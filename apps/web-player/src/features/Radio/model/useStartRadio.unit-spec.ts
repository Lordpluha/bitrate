import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const player = vi.hoisted(() => ({ playPlaylist: vi.fn() }))
const load = vi.hoisted(() => vi.fn())
const toastError = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => ({ isAuthenticated: true }))

vi.mock('@entities/Player', () => ({
  continuationPlaylistId: ({
    kind,
    seedTrackId,
  }: {
    kind: string
    seedTrackId: string
  }) => `${kind}:${seedTrackId}`,
  usePlayerStore: (select: (state: typeof player) => unknown) => select(player),
}))
vi.mock('@bitrate/ui-react', () => ({ toast: { error: toastError } }))
vi.mock('@/features/Radio/model/loadContinuationTracks', () => ({
  loadContinuationTracks: load,
}))
vi.mock('@/shared/hooks', () => ({ useAuth: () => auth }))

import type { PlayerTrack } from '@entities/Player'
import { useStartRadio } from './useStartRadio'

const seed = { id: 'seed', title: 'Night Drive' } as PlayerTrack
const next = { id: 'next', title: 'Neon' } as PlayerTrack

describe('useStartRadio', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    auth.isAuthenticated = true
  })

  it('plays the track first and the station after it', async () => {
    load.mockResolvedValue([next])
    const { result } = renderHook(() => useStartRadio())

    await act(() => result.current.startRadio({ track: seed }))

    expect(load).toHaveBeenCalledWith({
      knownIds: new Set(['seed']),
      report: true,
      seedTrackId: 'seed',
      surface: 'RADIO',
    })
    expect(player.playPlaylist).toHaveBeenCalledWith({
      currentPlaylistId: 'radio:seed',
      currentPlaylistName: 'Radio · Night Drive',
      startTrack: seed,
      startTrackIndex: 0,
      tracks: [seed, next],
    })
    expect(result.current.isStarting).toBe(false)
  })

  it('records nothing for a guest', async () => {
    auth.isAuthenticated = false
    load.mockResolvedValue([])
    const { result } = renderHook(() => useStartRadio())

    await act(() => result.current.startRadio({ track: seed }))

    expect(load).toHaveBeenCalledWith(
      expect.objectContaining({ report: false }),
    )
  })

  it('keeps the current music and says so when the station fails', async () => {
    load.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useStartRadio())

    await act(() => result.current.startRadio({ track: seed }))

    expect(player.playPlaylist).not.toHaveBeenCalled()
    expect(toastError).toHaveBeenCalledWith(
      "Couldn't start the radio. Try again in a moment.",
    )
    expect(result.current.isStarting).toBe(false)
  })

  it('shows the station as starting while it loads', async () => {
    let finish: (tracks: PlayerTrack[]) => void = () => undefined
    load.mockReturnValue(
      new Promise<PlayerTrack[]>((resolve) => {
        finish = resolve
      }),
    )
    const { result } = renderHook(() => useStartRadio())

    let started: Promise<void> = Promise.resolve()
    act(() => {
      started = result.current.startRadio({ track: seed })
    })
    expect(result.current.isStarting).toBe(true)

    await act(async () => {
      finish([])
      await started
    })
    expect(result.current.isStarting).toBe(false)
  })
})
