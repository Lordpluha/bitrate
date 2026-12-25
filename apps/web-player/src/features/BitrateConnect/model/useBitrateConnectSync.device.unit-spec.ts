import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePlayerStore } from '@/entities/Player'
import { track } from '../__tests__/track.fixture'
import type { ServerPlayer } from '../lib/playerSync'
import { readThisDeviceId, writeThisDeviceId } from '../lib/thisDevice'
import { useBitrateConnectSync } from './useBitrateConnectSync'

type RegisterInput = { id: string | null; isActive?: boolean; name: string }

const api = vi.hoisted(() => ({
  getServerPlayer: vi.fn<() => Promise<ServerPlayer | null>>(),
  registerDevice: vi.fn<(input: RegisterInput) => Promise<string>>(),
  saveServerPlayer: vi.fn(async () => undefined),
  saveServerQueue: vi.fn(async () => undefined),
}))
const auth = vi.hoisted(() => ({ isAuthenticated: true }))
vi.mock('../api/connectApi', () => api)
vi.mock('@shared/hooks', () => ({
  useAuth: () => ({ isAuthenticated: auth.isAuthenticated }),
}))

const CHROME_ON_LINUX =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'

const savedQueue: ServerPlayer = {
  currentTrack: track('b'),
  positionMs: 30_000,
  queue: [{ track: track('a') }, { track: track('b') }],
  repeatMode: 'off',
  shuffle: false,
}

const flush = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

const renderSync = () => renderHook(() => useBitrateConnectSync())

describe('useBitrateConnectSync device registration', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    usePlayerStore.getState().reset()
    window.localStorage.clear()
    auth.isAuthenticated = true
    api.getServerPlayer.mockResolvedValue(null)
    api.registerDevice.mockResolvedValue('device-1')
  })
  afterEach(() => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('registers under the id this browser saved and remembers the returned id', async () => {
    vi.spyOn(Navigator.prototype, 'userAgent', 'get').mockReturnValue(
      CHROME_ON_LINUX,
    )
    writeThisDeviceId('saved-id')
    api.registerDevice.mockResolvedValue('device-2')

    const { result } = renderSync()
    await flush()

    expect(api.registerDevice).toHaveBeenCalledWith({
      id: 'saved-id',
      name: 'Chrome on Linux',
    })
    expect(readThisDeviceId()).toBe('device-2')
    expect(result.current.deviceId).toBe('device-2')
  })

  it('stays idle and saves nothing while signed out', async () => {
    auth.isAuthenticated = false

    const { result } = renderSync()
    await flush()
    act(() => {
      usePlayerStore.getState().play(track('a'))
    })
    await flush(2_000)

    expect(result.current.deviceId).toBeNull()
    expect(api.registerDevice).not.toHaveBeenCalled()
    expect(api.saveServerPlayer).not.toHaveBeenCalled()
  })

  it('registers on sign-in and forgets the device on sign-out', async () => {
    auth.isAuthenticated = false
    const { rerender, result } = renderSync()
    await flush()

    auth.isAuthenticated = true
    rerender()
    await flush()
    expect(result.current.deviceId).toBe('device-1')

    auth.isAuthenticated = false
    rerender()
    await flush()
    expect(result.current.deviceId).toBeNull()
  })

  it('drops a registration that finishes after sign-out', async () => {
    api.getServerPlayer.mockResolvedValue(savedQueue)
    let finish: (id: string) => void = () => undefined
    api.registerDevice.mockReturnValue(
      new Promise<string>((resolve) => {
        finish = resolve
      }),
    )
    const { rerender, result } = renderSync()
    await flush()

    auth.isAuthenticated = false
    rerender()
    finish('device-1')
    await flush()

    expect(result.current.deviceId).toBeNull()
    expect(usePlayerStore.getState().currentTrack).toBeNull()
  })
})
