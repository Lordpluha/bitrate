import { act, renderHook } from '@testing-library/react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useHorizontalResize } from './useHorizontalResize'

type PointerTarget = {
  hasPointerCapture: (pointerId: number) => boolean
  releasePointerCapture: (pointerId: number) => void
  setPointerCapture: (pointerId: number) => void
}

const createTarget = (hasCapture = true) => ({
  hasPointerCapture: vi.fn<PointerTarget['hasPointerCapture']>(
    () => hasCapture,
  ),
  releasePointerCapture: vi.fn<PointerTarget['releasePointerCapture']>(),
  setPointerCapture: vi.fn<PointerTarget['setPointerCapture']>(),
})

const pointerEvent = (
  target: PointerTarget,
  pointerId: number,
  clientX = 0,
) => {
  const preventDefault = vi.fn()
  const event = {
    clientX,
    currentTarget: target,
    pointerId,
    preventDefault,
  } as unknown as ReactPointerEvent<HTMLElement>
  return { event, preventDefault }
}

const keyboard = {
  increaseKey: 'ArrowRight' as const,
  max: 100,
  min: 0,
  onResize: vi.fn<(value: number) => void>(),
  value: 50,
}

const setup = (disabled?: boolean, withStart = true) => {
  const onResize = vi.fn<(clientX: number) => void>()
  const onResizeStart = vi.fn()
  const hook = renderHook(() =>
    useHorizontalResize({
      disabled,
      keyboard,
      onResize,
      onResizeStart: withStart ? onResizeStart : undefined,
    }),
  )
  return { hook, onResize, onResizeStart }
}

describe('useHorizontalResize pointer handling', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('is idle until a pointer goes down', () => {
    const { hook } = setup()
    expect(hook.result.current.isResizing).toBe(false)
    expect(typeof hook.result.current.resizeHandleProps.onPointerDown).toBe(
      'function',
    )
  })

  it('starts resizing and captures the pointer on pointer down', () => {
    const { hook, onResizeStart } = setup()
    const target = createTarget()
    const { event, preventDefault } = pointerEvent(target, 7)

    act(() => hook.result.current.resizeHandleProps.onPointerDown(event))

    expect(preventDefault).toHaveBeenCalled()
    expect(target.setPointerCapture).toHaveBeenCalledWith(7)
    expect(hook.result.current.isResizing).toBe(true)
    expect(onResizeStart).toHaveBeenCalledTimes(1)
  })

  it('starts resizing without an onResizeStart callback', () => {
    const { hook } = setup(false, false)
    const { event } = pointerEvent(createTarget(), 1)

    expect(() =>
      act(() => hook.result.current.resizeHandleProps.onPointerDown(event)),
    ).not.toThrow()
    expect(hook.result.current.isResizing).toBe(true)
  })

  it('ignores pointer input while disabled', () => {
    const { hook, onResize, onResizeStart } = setup(true)
    const target = createTarget()
    const { event, preventDefault } = pointerEvent(target, 3, 40)

    act(() => hook.result.current.resizeHandleProps.onPointerDown(event))
    act(() => hook.result.current.resizeHandleProps.onPointerMove(event))

    expect(preventDefault).not.toHaveBeenCalled()
    expect(target.setPointerCapture).not.toHaveBeenCalled()
    expect(hook.result.current.isResizing).toBe(false)
    expect(onResizeStart).not.toHaveBeenCalled()
    expect(onResize).not.toHaveBeenCalled()
  })

  it('reports moves only for the captured pointer', () => {
    const { hook, onResize } = setup()
    const target = createTarget()
    const props = () => hook.result.current.resizeHandleProps

    act(() => props().onPointerMove(pointerEvent(target, 2, 10).event))
    expect(onResize).not.toHaveBeenCalled()

    act(() => props().onPointerDown(pointerEvent(target, 2).event))
    act(() => props().onPointerMove(pointerEvent(target, 9, 20).event))
    expect(onResize).not.toHaveBeenCalled()

    act(() => props().onPointerMove(pointerEvent(target, 2, 30).event))
    expect(onResize).toHaveBeenCalledWith(30)
  })

  it.each(['onPointerUp', 'onPointerCancel', 'onLostPointerCapture'] as const)(
    'finishes the resize on %s',
    (handler) => {
      const { hook, onResize } = setup()
      const target = createTarget()
      const props = () => hook.result.current.resizeHandleProps

      act(() => props().onPointerDown(pointerEvent(target, 4).event))
      act(() => props()[handler](pointerEvent(target, 4).event))

      expect(target.releasePointerCapture).toHaveBeenCalledWith(4)
      expect(hook.result.current.isResizing).toBe(false)

      act(() => props().onPointerMove(pointerEvent(target, 4, 50).event))
      expect(onResize).not.toHaveBeenCalled()
    },
  )

  it('does not release a capture the element no longer holds', () => {
    const { hook } = setup()
    const target = createTarget(false)
    const props = () => hook.result.current.resizeHandleProps

    act(() => props().onPointerDown(pointerEvent(target, 5).event))
    act(() => props().onPointerUp(pointerEvent(target, 5).event))

    expect(target.hasPointerCapture).toHaveBeenCalledWith(5)
    expect(target.releasePointerCapture).not.toHaveBeenCalled()
    expect(hook.result.current.isResizing).toBe(false)
  })

  it('keeps resizing when a different pointer is released', () => {
    const { hook, onResize } = setup()
    const target = createTarget()
    const props = () => hook.result.current.resizeHandleProps

    act(() => props().onPointerDown(pointerEvent(target, 6).event))
    act(() => props().onPointerUp(pointerEvent(target, 8).event))

    expect(target.releasePointerCapture).not.toHaveBeenCalled()
    expect(hook.result.current.isResizing).toBe(true)

    act(() => props().onPointerMove(pointerEvent(target, 6, 15).event))
    expect(onResize).toHaveBeenCalledWith(15)
  })
})
