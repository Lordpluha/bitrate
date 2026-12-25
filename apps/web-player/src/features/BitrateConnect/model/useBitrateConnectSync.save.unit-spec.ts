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

/** Renders the hook, plays a list of a and b, lets the first save finish, then clears mocks. */
const startPlaying = async () => {
  renderHook(() => useBitrateConnectSync())
  await flush()
  act(() => {
    player().playPlaylist({
      currentPlaylistId: 'p1',
      currentPlaylistName: 'Mix',
      startTrack: track('a'),
      tracks: [track('a'), track('b')],
    })
  })
  await flush(1_000)
  vi.clearAllMocks()
}

describe('useBitrateConnectSync saving', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    player().reset()
  })
  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it.each([
    ['another track', () => player().play(track('b'))],
    ['shuffle', () => player().setShuffleEnabled(true)],
    ['repeat mode', () => player().setRepeatMode('one')],
    ['list', () => player().setPlaylistTracks([track('a'), track('c')])],
    ['pause', () => player().pause()],
  ])('saves the player after a change of %s', async (_change, apply) => {
    await startPlaying()

    act(apply)
    await flush(999)
    expect(api.saveServerPlayer).not.toHaveBeenCalled()
    await flush(1)

    expect(api.saveServerPlayer).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['volume', () => player().setVolume(0.9)],
    ['position', () => player().setCurrentTime(12)],
  ])('does not save after a change of %s alone', async (_change, apply) => {
    await startPlaying()

    act(apply)
    await flush(1_000)

    expect(api.saveServerPlayer).not.toHaveBeenCalled()
  })

  it('saves a burst of changes once, after it settles', async () => {
    await startPlaying()

    act(() => player().setShuffleEnabled(true))
    await flush(600)
    act(() => player().setRepeatMode('all'))
    await flush(600)
    expect(api.saveServerPlayer).not.toHaveBeenCalled()
    await flush(400)

    expect(api.saveServerPlayer).toHaveBeenCalledTimes(1)
  })

  it('saves the queue again only when it changes', async () => {
    await startPlaying()

    act(() => player().setShuffleEnabled(true))
    await flush(1_000)
    expect(api.saveServerQueue).not.toHaveBeenCalled()

    act(() => player().setPlaylistTracks([track('a'), track('c')]))
    await flush(1_000)
    expect(api.saveServerQueue).toHaveBeenCalledWith({ trackIds: ['a', 'c'] })
  })

  it('saves nothing when the player is cleared before the save', async () => {
    await startPlaying()

    act(() => player().setShuffleEnabled(true))
    act(() => player().reset())
    await flush(1_000)

    expect(api.saveServerQueue).not.toHaveBeenCalled()
    expect(api.saveServerPlayer).not.toHaveBeenCalled()
  })
})
