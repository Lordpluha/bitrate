import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const feedback = vi.hoisted(() => ({
  showApiErrorToast: vi.fn<(error: unknown, message: string) => void>(),
  showApiSuccessToast: vi.fn<(message: string) => void>(),
}))

vi.mock('@/shared/api/feedback', () => feedback)
vi.mock('@/shared/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}))

import { usePlaylistActionMenus } from './usePlaylistActionMenus'

type MenusResult = { current: ReturnType<typeof usePlaylistActionMenus> }

const writeText = vi.fn<(text: string) => Promise<void>>()

const pointerDownOn = (target: EventTarget) => {
  act(() => {
    target.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  })
}

/** Renders the hook with both menus mounted in the document and opened. */
const renderOpenMenus = () => {
  const more = document.createElement('div')
  const view = document.createElement('div')
  document.body.append(more, view)
  const hook = renderHook(() => usePlaylistActionMenus())
  hook.result.current.moreMenuRef.current = more
  hook.result.current.viewMenuRef.current = view
  openBoth(hook.result)
  return { ...hook, more, view }
}

const openBoth = (result: MenusResult) => {
  act(() => result.current.toggleMoreMenu())
  act(() => result.current.toggleViewMenu())
}

describe('usePlaylistActionMenus', () => {
  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
  })

  afterEach(() => {
    feedback.showApiErrorToast.mockReset()
    feedback.showApiSuccessToast.mockReset()
    document.body.replaceChildren()
  })

  it('starts with both menus closed', () => {
    const { result } = renderHook(() => usePlaylistActionMenus())

    expect(result.current.isMoreOpen).toBe(false)
    expect(result.current.isViewMenuOpen).toBe(false)
  })

  it('toggles each menu independently', () => {
    const { result } = renderHook(() => usePlaylistActionMenus())

    act(() => result.current.toggleMoreMenu())
    expect(result.current.isMoreOpen).toBe(true)
    expect(result.current.isViewMenuOpen).toBe(false)

    act(() => result.current.toggleViewMenu())
    expect(result.current.isViewMenuOpen).toBe(true)

    act(() => result.current.toggleMoreMenu())
    act(() => result.current.toggleViewMenu())
    expect(result.current.isMoreOpen).toBe(false)
    expect(result.current.isViewMenuOpen).toBe(false)
  })

  it('closes the more menu and lets callers set the view menu', () => {
    const { result } = renderHook(() => usePlaylistActionMenus())
    act(() => result.current.toggleMoreMenu())

    act(() => result.current.closeMoreMenu())
    act(() => result.current.setIsViewMenuOpen(true))

    expect(result.current.isMoreOpen).toBe(false)
    expect(result.current.isViewMenuOpen).toBe(true)
  })

  it('closes both menus on a pointer down outside them', () => {
    const { result } = renderOpenMenus()

    pointerDownOn(document.body)

    expect(result.current.isMoreOpen).toBe(false)
    expect(result.current.isViewMenuOpen).toBe(false)
  })

  it('keeps both menus open on a pointer down inside either menu', () => {
    const { result, more, view } = renderOpenMenus()
    const insideMore = more.appendChild(document.createElement('button'))

    pointerDownOn(insideMore)
    pointerDownOn(view)

    expect(result.current.isMoreOpen).toBe(true)
    expect(result.current.isViewMenuOpen).toBe(true)
  })

  it('closes menus on outside pointer down while the menus are unmounted', () => {
    const { result } = renderHook(() => usePlaylistActionMenus())
    openBoth(result)

    pointerDownOn(document.body)

    expect(result.current.isMoreOpen).toBe(false)
    expect(result.current.isViewMenuOpen).toBe(false)
  })

  it('subscribes once and unsubscribes on unmount', () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const { rerender, unmount } = renderHook(() => usePlaylistActionMenus())
    rerender()

    const subscriptions = add.mock.calls.filter(
      ([type]) => type === 'pointerdown',
    )
    expect(subscriptions).toHaveLength(1)

    unmount()
    expect(remove).toHaveBeenCalledWith('pointerdown', subscriptions[0]?.[1])
    add.mockRestore()
    remove.mockRestore()
  })

  it('copies the page link, confirms it and closes the more menu', async () => {
    const { result } = renderHook(() => usePlaylistActionMenus())
    act(() => result.current.toggleMoreMenu())

    await act(() => result.current.copyLink())

    expect(writeText).toHaveBeenCalledWith(window.location.href)
    expect(feedback.showApiSuccessToast).toHaveBeenCalledWith(
      'playlist.linkCopied',
    )
    expect(feedback.showApiErrorToast).not.toHaveBeenCalled()
    expect(result.current.isMoreOpen).toBe(false)
  })

  it('reports a clipboard failure and keeps the more menu open', async () => {
    const failure = new Error('denied')
    writeText.mockRejectedValue(failure)
    const { result } = renderHook(() => usePlaylistActionMenus())
    act(() => result.current.toggleMoreMenu())

    await act(() => result.current.copyLink())

    expect(feedback.showApiErrorToast).toHaveBeenCalledWith(
      failure,
      'playlist.copyFailed',
    )
    expect(feedback.showApiSuccessToast).not.toHaveBeenCalled()
    expect(result.current.isMoreOpen).toBe(true)
  })
})
