import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useInstallPrompt } from './useInstallPrompt'

type PromptShape = { prompt?: unknown; userChoice?: unknown }

const choice = () => Promise.resolve({ outcome: 'dismissed', platform: 'web' })

/** Fires a `beforeinstallprompt` event carrying only the given fields. */
const fireEvent = (shape: PromptShape) => {
  const event = Object.assign(
    new Event('beforeinstallprompt', { cancelable: true }),
    shape,
  )
  act(() => {
    window.dispatchEvent(event)
  })
  return event
}

describe('useInstallPrompt event guard', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each<[string, PromptShape]>([
    ['carries neither prompt nor userChoice', {}],
    ['has userChoice but no prompt', { userChoice: choice() }],
    [
      'has a prompt that is not a function',
      { prompt: 'x', userChoice: choice() },
    ],
    ['has a prompt but no userChoice', { prompt: vi.fn() }],
    [
      'has a userChoice that is not a promise',
      { prompt: vi.fn(), userChoice: {} },
    ],
  ])('ignores an event that %s', (_label, shape) => {
    const { result } = renderHook(() => useInstallPrompt())

    const event = fireEvent(shape)

    expect(event.defaultPrevented).toBe(false)
    expect(result.current.canInstall).toBe(false)
  })

  it('does nothing when asked to install without a prompt', async () => {
    const { result } = renderHook(() => useInstallPrompt())

    await act(async () => {
      await expect(result.current.install()).resolves.toBeUndefined()
    })

    expect(result.current.canInstall).toBe(false)
  })

  it('stops listening to the browser once unmounted', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderHook(() => useInstallPrompt())

    unmount()

    const event = fireEvent({ prompt: vi.fn(), userChoice: choice() })
    expect(event.defaultPrevented).toBe(false)
    for (const type of ['beforeinstallprompt', 'appinstalled']) {
      const handler = add.mock.calls.find(([name]) => name === type)?.[1]
      expect(handler).toBeDefined()
      expect(remove).toHaveBeenCalledWith(type, handler)
    }
  })
})
