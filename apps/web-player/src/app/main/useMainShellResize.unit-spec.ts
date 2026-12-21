import { act, renderHook } from '@testing-library/react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettingsStore } from '@/entities/Settings'
import { useMainShellResize } from './useMainShellResize'

type ShellCase = { hasPlayer?: boolean; panel?: boolean; width?: number }

const originalWidth = window.innerWidth

const setWindowWidth = (width: number) => {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: width,
  })
}

const renderShell = ({
  hasPlayer = true,
  panel = true,
  width = 1440,
}: ShellCase = {}) => {
  setWindowWidth(width)
  useSettingsStore.setState({ nowPlayingPanel: panel })
  return renderHook(() => useMainShellResize({ hasPlayer }))
}

const pointerEvent = (clientX = 0) =>
  ({
    clientX,
    currentTarget: {
      hasPointerCapture: () => false,
      releasePointerCapture: vi.fn(),
      setPointerCapture: vi.fn(),
    },
    pointerId: 1,
    preventDefault: vi.fn(),
  }) as unknown as ReactPointerEvent<HTMLElement>

describe('useMainShellResize', () => {
  beforeEach(() => {
    useSettingsStore.setState({ nowPlayingPanel: true })
  })

  afterEach(() => {
    setWindowWidth(originalWidth)
    vi.restoreAllMocks()
  })

  it.each<[string, ShellCase, boolean]>([
    ['a player, the panel setting and a wide window', {}, true],
    ['the window exactly at the breakpoint', { width: 1280 }, true],
    ['a window just under the breakpoint', { width: 1279 }, false],
    ['no player', { hasPlayer: false }, false],
    ['the Now Playing panel turned off', { panel: false }, false],
  ])('shows the right sidebar given %s', (_, shellCase, expected) => {
    const { result } = renderShell(shellCase)

    expect(result.current.hasRightSidebar).toBe(expected)
  })

  it('lays out the default grid with and without the right sidebar', () => {
    expect(renderShell().result.current.gridTemplateColumns).toBe(
      '16% 8px minmax(0, 1fr) 8px 22.6%',
    )
    expect(
      renderShell({ hasPlayer: false }).result.current.gridTemplateColumns,
    ).toBe('16% 8px minmax(0, 1fr)')
  })

  it('reports default resize limits for both handles', () => {
    const { result } = renderShell()

    expect(result.current.leftResizeLimits).toEqual({
      max: 30,
      min: 10,
      value: 16,
    })
    expect(result.current.rightResizeLimits).toEqual({
      max: 30,
      min: 16,
      value: 22.6,
    })
  })

  it('reports the expanded library as filling the left limits', () => {
    const { result } = renderShell()

    act(() => result.current.handleToggleLibraryExpanded())

    expect(result.current.isLibraryExpanded).toBe(true)
    expect(result.current.leftResizeLimits).toEqual({
      max: 100,
      min: 10,
      value: 100,
    })
  })

  it('wires the panel actions to the layout', () => {
    const { result } = renderShell()

    act(() => result.current.handleToggleLibraryCollapsed())
    expect(result.current.isLibraryCollapsed).toBe(true)

    act(() => result.current.handleCollapseRightSidebar())
    expect(result.current.isRightSidebarCollapsed).toBe(true)
    expect(result.current.rightResizeLimits.value).toBe(4)

    act(() => result.current.handleExpandRightSidebar())
    expect(result.current.isRightSidebarCollapsed).toBe(false)
  })

  it('resizes the library by dragging its handle across the shell', () => {
    const { result } = renderShell()
    const shell = document.createElement('div')
    vi.spyOn(shell, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      right: 1100,
      width: 1000,
    } as DOMRect)
    result.current.shellRef.current = shell

    expect(result.current.isResizing).toBe(false)
    act(() =>
      result.current.leftResizeHandleProps.onPointerDown(pointerEvent()),
    )
    expect(result.current.isResizing).toBe(true)

    act(() =>
      result.current.leftResizeHandleProps.onPointerMove(pointerEvent(300)),
    )
    expect(result.current.gridTemplateColumns).toBe(
      '20% 8px minmax(0, 1fr) 8px 22.6%',
    )
  })

  it('is resizing while only the right handle is dragged', () => {
    const { result } = renderShell()

    act(() =>
      result.current.rightResizeHandleProps.onPointerDown(pointerEvent()),
    )

    expect(result.current.isResizing).toBe(true)
  })
})
