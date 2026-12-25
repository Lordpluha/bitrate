import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

type HookProps = { delayMs: number; value: string }

const renderDebounced = (initialProps: HookProps) =>
  renderHook((props: HookProps) => useDebouncedValue(props), { initialProps })

describe('useDebouncedValue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns the initial value immediately', () => {
    const { result } = renderDebounced({ delayMs: 300, value: 'a' })

    expect(result.current).toBe('a')
  })

  it('returns a new value only after the delay has passed', () => {
    const { rerender, result } = renderDebounced({ delayMs: 300, value: 'a' })

    rerender({ delayMs: 300, value: 'ab' })
    act(() => vi.advanceTimersByTime(299))
    expect(result.current).toBe('a')

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe('ab')
  })

  it('restarts the delay while the value keeps changing', () => {
    const { rerender, result } = renderDebounced({ delayMs: 300, value: 'a' })

    rerender({ delayMs: 300, value: 'ab' })
    act(() => vi.advanceTimersByTime(200))
    rerender({ delayMs: 300, value: 'abc' })
    act(() => vi.advanceTimersByTime(200))
    expect(result.current).toBe('a')

    act(() => vi.advanceTimersByTime(100))
    expect(result.current).toBe('abc')
  })

  it('never applies a superseded value', () => {
    const { rerender, result } = renderDebounced({ delayMs: 300, value: 'a' })

    rerender({ delayMs: 300, value: 'ab' })
    act(() => vi.advanceTimersByTime(200))
    rerender({ delayMs: 300, value: 'abc' })
    act(() => vi.advanceTimersByTime(150))

    expect(result.current).toBe('a')
  })

  it('uses a changed delay for the pending value', () => {
    const { rerender, result } = renderDebounced({ delayMs: 300, value: 'a' })

    rerender({ delayMs: 300, value: 'ab' })
    rerender({ delayMs: 50, value: 'ab' })
    act(() => vi.advanceTimersByTime(50))

    expect(result.current).toBe('ab')
  })

  it('drops the pending value on unmount', () => {
    const { rerender, unmount } = renderDebounced({ delayMs: 300, value: 'a' })

    rerender({ delayMs: 300, value: 'ab' })
    unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})
