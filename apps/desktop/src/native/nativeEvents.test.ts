import { isTauri } from '@tauri-apps/api/core'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { onNavigateRequest, onPlaybackCommand, onUpdateProgress } from './nativeEvents'

vi.mock('@tauri-apps/api/core', () => ({ isTauri: vi.fn() }))
vi.mock('@tauri-apps/api/event', () => ({ listen: vi.fn() }))

const unlisten: UnlistenFn = vi.fn()

/** Subscribes in a Tauri window and returns the handler registered for the given event. */
const subscribe = async (
  event: string,
  register: () => Promise<UnlistenFn>,
): Promise<(payload: unknown) => void> => {
  vi.mocked(isTauri).mockReturnValue(true)
  vi.mocked(listen).mockResolvedValue(unlisten)
  await expect(register()).resolves.toBe(unlisten)
  expect(listen).toHaveBeenCalledOnce()
  const [name, handler] = vi.mocked(listen).mock.calls[0] ?? []
  expect(name).toBe(event)
  return (payload) => handler?.({ event, id: 1, payload })
}

afterEach(() => {
  vi.mocked(isTauri).mockReset()
  vi.mocked(listen).mockReset()
})

describe('outside Tauri', () => {
  it.each([
    ['playback', onPlaybackCommand],
    ['navigate', onNavigateRequest],
    ['update progress', onUpdateProgress],
  ] as const)(
    'the %s subscription listens to nothing and resolves to a no-op',
    async (_, register) => {
      vi.mocked(isTauri).mockReturnValue(false)
      const off = await register(vi.fn())

      expect(listen).not.toHaveBeenCalled()
      expect(off).toBeTypeOf('function')
      expect(off()).toBeUndefined()
    },
  )
})

describe('onPlaybackCommand', () => {
  it.each(['toggle', 'next', 'previous'])('forwards the %s command', async (command) => {
    const onCommand = vi.fn()
    const emit = await subscribe('bitrate://playback', () => onPlaybackCommand(onCommand))
    emit(command)

    expect(onCommand).toHaveBeenCalledExactlyOnceWith(command)
  })

  it.each([['shuffle'], [''], [null], [1]])('ignores the payload %j', async (payload) => {
    const onCommand = vi.fn()
    const emit = await subscribe('bitrate://playback', () => onPlaybackCommand(onCommand))
    emit(payload)

    expect(onCommand).not.toHaveBeenCalled()
  })
})

describe('onNavigateRequest', () => {
  it.each(['/', '/albums/1', '/search?q=a//b'])('forwards the in-app path %s', async (path) => {
    const onNavigate = vi.fn()
    const emit = await subscribe('bitrate://navigate', () => onNavigateRequest(onNavigate))
    emit(path)

    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(path)
  })

  it.each([
    ['protocol-relative URL', '//evil.example/x'],
    ['absolute URL', 'https://evil.example/a/b'],
    ['relative path', 'albums/1'],
    ['empty string', ''],
    ['non-string', 42],
    ['missing payload', undefined],
  ])('ignores a %s', async (_, payload) => {
    const onNavigate = vi.fn()
    const emit = await subscribe('bitrate://navigate', () => onNavigateRequest(onNavigate))
    emit(payload)

    expect(onNavigate).not.toHaveBeenCalled()
  })
})

describe('onUpdateProgress', () => {
  it.each([0, 42.5, 100])('forwards the percentage %d', async (percent) => {
    const onProgress = vi.fn()
    const emit = await subscribe('bitrate://update-progress', () => onUpdateProgress(onProgress))
    emit(percent)

    expect(onProgress).toHaveBeenCalledExactlyOnceWith(percent)
  })

  it.each([['50'], [null], [undefined]])('ignores the payload %j', async (payload) => {
    const onProgress = vi.fn()
    const emit = await subscribe('bitrate://update-progress', () => onUpdateProgress(onProgress))
    emit(payload)

    expect(onProgress).not.toHaveBeenCalled()
  })
})
