import { renderHook } from '@testing-library/react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useHorizontalResize } from './useHorizontalResize'

type KeyboardOptions = {
  disabled?: boolean
  increaseKey?: 'ArrowLeft' | 'ArrowRight'
  step?: number
  value?: number
  withStart?: boolean
}

const onKeyboardResize = vi.fn<(value: number) => void>()
const onResizeStart = vi.fn()

const pressKey = (key: string, options: KeyboardOptions = {}) => {
  const { result } = renderHook(() =>
    useHorizontalResize({
      disabled: options.disabled,
      keyboard: {
        increaseKey: options.increaseKey ?? 'ArrowRight',
        max: 100,
        min: 10,
        onResize: onKeyboardResize,
        step: options.step,
        value: options.value ?? 50,
      },
      onResize: vi.fn(),
      onResizeStart: options.withStart === false ? undefined : onResizeStart,
    }),
  )
  const preventDefault = vi.fn()
  const event = {
    key,
    preventDefault,
  } as unknown as ReactKeyboardEvent<HTMLElement>
  result.current.resizeHandleProps.onKeyDown(event)
  return { preventDefault }
}

describe('useHorizontalResize keyboard handling', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('moves one unit toward the increase key by default', () => {
    const { preventDefault } = pressKey('ArrowRight')

    expect(onKeyboardResize).toHaveBeenCalledWith(51)
    expect(preventDefault).toHaveBeenCalled()
    expect(onResizeStart).toHaveBeenCalledTimes(1)
  })

  it('moves one unit away with the opposite arrow', () => {
    pressKey('ArrowLeft')
    expect(onKeyboardResize).toHaveBeenCalledWith(49)
  })

  it('applies a custom step in both directions', () => {
    pressKey('ArrowRight', { step: 5 })
    expect(onKeyboardResize).toHaveBeenLastCalledWith(55)

    pressKey('ArrowLeft', { step: 5 })
    expect(onKeyboardResize).toHaveBeenLastCalledWith(45)
  })

  it('honours ArrowLeft as the increase key', () => {
    pressKey('ArrowLeft', { increaseKey: 'ArrowLeft', step: 4 })
    expect(onKeyboardResize).toHaveBeenLastCalledWith(54)

    pressKey('ArrowRight', { increaseKey: 'ArrowLeft', step: 4 })
    expect(onKeyboardResize).toHaveBeenLastCalledWith(46)
  })

  it('clamps the next value to the min and max', () => {
    pressKey('ArrowRight', { step: 5, value: 98 })
    expect(onKeyboardResize).toHaveBeenLastCalledWith(100)

    pressKey('ArrowLeft', { step: 5, value: 12 })
    expect(onKeyboardResize).toHaveBeenLastCalledWith(10)
  })

  it('jumps to the min on Home and to the max on End', () => {
    const home = pressKey('Home')
    expect(onKeyboardResize).toHaveBeenLastCalledWith(10)
    expect(home.preventDefault).toHaveBeenCalled()

    const end = pressKey('End')
    expect(onKeyboardResize).toHaveBeenLastCalledWith(100)
    expect(end.preventDefault).toHaveBeenCalled()
    expect(onKeyboardResize).toHaveBeenCalledTimes(2)
    expect(onResizeStart).toHaveBeenCalledTimes(2)
  })

  it('ignores keys that do not resize', () => {
    const { preventDefault } = pressKey('Enter')

    expect(onKeyboardResize).not.toHaveBeenCalled()
    expect(onResizeStart).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it.each(['ArrowRight', 'Home'])('ignores %s while disabled', (key) => {
    const { preventDefault } = pressKey(key, { disabled: true })

    expect(onKeyboardResize).not.toHaveBeenCalled()
    expect(onResizeStart).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it('resizes without an onResizeStart callback', () => {
    expect(() => pressKey('End', { withStart: false })).not.toThrow()
    expect(onKeyboardResize).toHaveBeenCalledWith(100)
  })
})
