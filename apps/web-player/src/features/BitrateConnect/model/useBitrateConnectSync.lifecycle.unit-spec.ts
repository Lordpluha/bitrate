import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePlayerStore } from '@/entities/Player'
import { track } from '../__tests__/track.fixture'
import { useBitrateConnectSync } from './useBitrateConnectSync'

type RegisterInput = { id: string | null; isActive?: boolean; name: string }

const api = vi.hoisted(() => ({
  getServerPlayer: vi.fn(async () => null),
  registerDevice: vi.fn(async (_input: RegisterInput) => 'device-1'),
  saveServerPlayer: vi.fn(async (_body: { isPlaying?: boolean }) => undefined),
  saveServerQueue: vi.fn(async (_body: { trackIds: string[] }) => undefined),
}))
vi.mock('../api/connectApi', () => api)
vi.mock('@shared/hooks', () => ({ useAuth: () => ({ isAuthenticated: true }) }))

const player = () => usePlayerStore.getState()

const flush = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

const renderSync = async () => {
  const view = renderHook(() => useBitrateConnectSync())
  await flush()
  return view
}

const playList = () =>
  act(() => {
    player().playPlaylist({
      currentPlaylistId: 'p1',
      currentPlaylistName: 'Mix',
      startTrack: track('a'),
      tracks: [track('a'), track('b')],
    })
  })

/** How many times this browser told the server it became the active device. */
const activations = () =>
  api.registerDevice.mock.calls.filter(([input]) => input.isActive === true)
    .length

describe('useBitrateConnectSync active device', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    player().reset()
  })
  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('claims the active device once per stretch of playback', async () => {
    await renderSync()
    playList()
    await flush(1_000)
    act(() => player().setShuffleEnabled(true))
    await flush(1_000)

    expect(activations()).toBe(1)
  })

  it('does not claim the device for a change made while paused', async () => {
    await renderSync()
    act(() => {
      player().playPlaylist({
        currentPlaylistId: 'p1',
        currentPlaylistName: 'Mix',
        startTrack: track('a'),
        tracks: [track('a')],
      })
      player().pause()
    })
    await flush(1_000)

    expect(api.saveServerPlayer).toHaveBeenCalledWith(
      expect.objectContaining({ isPlaying: false }),
    )
    expect(activations()).toBe(0)
  })

  it('claims the device again when playback resumes after a pause', async () => {
    await renderSync()
    playList()
    await flush(1_000)
    act(() => player().pause())
    await flush(1_000)
    expect(activations()).toBe(1)

    act(() => player().togglePlay())
    await flush(1_000)
    expect(activations()).toBe(2)
  })
})

describe('useBitrateConnectSync position and cleanup', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    player().reset()
  })
  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('saves the position every 15 seconds while playing', async () => {
    await renderSync()
    playList()
    await flush(1_000)
    vi.clearAllMocks()

    await flush(15_000)

    expect(api.saveServerPlayer).toHaveBeenCalledTimes(1)
  })

  it('does not save the position while paused', async () => {
    await renderSync()
    playList()
    act(() => player().pause())
    await flush(1_000)
    vi.clearAllMocks()

    await flush(31_000)

    expect(api.saveServerPlayer).not.toHaveBeenCalled()
  })

  it('stops saving after unmount', async () => {
    const { unmount } = await renderSync()
    playList()
    await flush(1_000)
    vi.clearAllMocks()

    unmount()
    act(() => player().play(track('b')))
    await flush(31_000)

    expect(api.saveServerPlayer).not.toHaveBeenCalled()
  })

  it('drops a save still waiting when it unmounts', async () => {
    const { unmount } = await renderSync()
    playList()

    unmount()
    await flush(1_000)

    expect(api.saveServerPlayer).not.toHaveBeenCalled()
  })
})
