import { act, renderHook } from '@testing-library/react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  RefObject,
} from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useMainShellResizers } from './useMainShellResizers'

type ResizersParams = Parameters<typeof useMainShellResizers>[0]

const shellWithRect = (rect: Pick<DOMRect, 'left' | 'right' | 'width'>) => {
  const shell = document.createElement('div')
  vi.spyOn(shell, 'getBoundingClientRect').mockReturnValue(rect as DOMRect)
  return shell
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

const keyEvent = (key: string) =>
  ({
    key,
    preventDefault: vi.fn(),
  }) as unknown as ReactKeyboardEvent<HTMLElement>

const renderResizers = (overrides: Partial<ResizersParams> = {}) => {
  const shellRef: RefObject<HTMLDivElement | null> = {
    current: shellWithRect({ left: 100, right: 1100, width: 1000 }),
  }
  const params: ResizersParams = {
    isRightSidebarCollapsed: false,
    leftSidebarMaxSize: 30,
    leftSidebarSize: 16,
    rightSidebarMaxSize: 30,
    rightSidebarSize: 22,
    setIsLibraryCollapsed: vi.fn(),
    setIsLibraryExpanded: vi.fn(),
    setIsRightSidebarCollapsed: vi.fn(),
    setLeftSidebarSize: vi.fn(),
    setRightSidebarSize: vi.fn(),
    shellRef,
    ...overrides,
  }
  const view = renderHook(() => useMainShellResizers(params))
  return { params, view }
}

const drag = (
  handle: ReturnType<typeof useMainShellResizers>['leftResize'],
  clientX: number,
) => {
  act(() => handle.resizeHandleProps.onPointerDown(pointerEvent()))
  act(() => handle.resizeHandleProps.onPointerMove(pointerEvent(clientX)))
}

describe('useMainShellResizers — left handle', () => {
  it('sizes the library to the pointer position as a share of the shell', () => {
    const { params, view } = renderResizers()

    drag(view.result.current.leftResize, 300)

    expect(params.setLeftSidebarSize).toHaveBeenCalledWith(20)
    expect(view.result.current.leftResize.isResizing).toBe(true)
  })

  it('leaves the expanded and collapsed views when a drag starts', () => {
    const { params, view } = renderResizers()

    drag(view.result.current.leftResize, 300)

    expect(params.setIsLibraryExpanded).toHaveBeenCalledWith(false)
    expect(params.setIsLibraryCollapsed).toHaveBeenCalledWith(false)
  })

  it('ignores pointer moves while the shell is not mounted', () => {
    const { params, view } = renderResizers({ shellRef: { current: null } })

    expect(() => drag(view.result.current.leftResize, 300)).not.toThrow()
    expect(params.setLeftSidebarSize).not.toHaveBeenCalled()
  })

  it('steps and jumps the library width from the keyboard', () => {
    const { params, view } = renderResizers()
    const { onKeyDown } = view.result.current.leftResize.resizeHandleProps

    act(() => onKeyDown(keyEvent('ArrowRight')))
    act(() => onKeyDown(keyEvent('End')))
    act(() => onKeyDown(keyEvent('Home')))

    expect(params.setLeftSidebarSize).toHaveBeenNthCalledWith(1, 17)
    expect(params.setLeftSidebarSize).toHaveBeenNthCalledWith(2, 30)
    expect(params.setLeftSidebarSize).toHaveBeenNthCalledWith(3, 10)
  })
})

describe('useMainShellResizers — right handle', () => {
  it('sizes the sidebar from the shell right edge and keeps it open', () => {
    const { params, view } = renderResizers()

    drag(view.result.current.rightResize, 900)

    expect(params.setRightSidebarSize).toHaveBeenCalledWith(20)
    expect(params.setIsRightSidebarCollapsed).toHaveBeenCalledWith(false)
    expect(view.result.current.rightResize.isResizing).toBe(true)
  })

  it('marks the sidebar collapsed once it reaches the collapsed size', () => {
    const { params, view } = renderResizers({ rightSidebarMaxSize: 4 })

    drag(view.result.current.rightResize, 900)

    expect(params.setRightSidebarSize).toHaveBeenCalledWith(4)
    expect(params.setIsRightSidebarCollapsed).toHaveBeenCalledWith(true)
  })

  it('ignores pointer moves while the shell is not mounted', () => {
    const { params, view } = renderResizers({ shellRef: { current: null } })

    expect(() => drag(view.result.current.rightResize, 900)).not.toThrow()
    expect(params.setRightSidebarSize).not.toHaveBeenCalled()
  })

  it('cannot be dragged while the sidebar is collapsed', () => {
    const { params, view } = renderResizers({ isRightSidebarCollapsed: true })

    drag(view.result.current.rightResize, 900)

    expect(view.result.current.rightResize.isResizing).toBe(false)
    expect(params.setRightSidebarSize).not.toHaveBeenCalled()
  })

  it('steps and jumps the sidebar width from the keyboard', () => {
    const { params, view } = renderResizers()
    const { onKeyDown } = view.result.current.rightResize.resizeHandleProps

    act(() => onKeyDown(keyEvent('ArrowLeft')))
    act(() => onKeyDown(keyEvent('End')))
    act(() => onKeyDown(keyEvent('Home')))

    expect(params.setRightSidebarSize).toHaveBeenNthCalledWith(1, 23)
    expect(params.setRightSidebarSize).toHaveBeenNthCalledWith(2, 30)
    expect(params.setRightSidebarSize).toHaveBeenNthCalledWith(3, 16)
  })
})
