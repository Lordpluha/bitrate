import { renderHook } from '@testing-library/react'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

interface Props {
  value: string
  delay: number
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function render(initial: Props) {
  return renderHook(
    ({ value, delay }: Props) => useDebouncedValue(value, delay),
    {
      initialProps: initial,
    },
  )
}

describe('useDebouncedValue', () => {
  it('starts with the first value', () => {
    const { result } = render({ value: 'a', delay: 300 })

    expect(result.current).toBe('a')
  })

  it('follows a new value only after the delay', () => {
    const { result, rerender } = render({ value: 'a', delay: 300 })

    rerender({ value: 'ab', delay: 300 })
    act(() => vi.advanceTimersByTime(299))
    expect(result.current).toBe('a')

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe('ab')
  })

  it('restarts the wait while the value keeps changing', () => {
    const { result, rerender } = render({ value: 'a', delay: 300 })

    rerender({ value: 'ab', delay: 300 })
    act(() => vi.advanceTimersByTime(200))
    rerender({ value: 'abc', delay: 300 })
    act(() => vi.advanceTimersByTime(200))
    expect(result.current).toBe('a')

    act(() => vi.advanceTimersByTime(100))
    expect(result.current).toBe('abc')
  })

  it('waits for a changed delay', () => {
    const { result, rerender } = render({ value: 'a', delay: 300 })

    rerender({ value: 'ab', delay: 300 })
    rerender({ value: 'ab', delay: 1000 })
    act(() => vi.advanceTimersByTime(300))
    expect(result.current).toBe('a')

    act(() => vi.advanceTimersByTime(700))
    expect(result.current).toBe('ab')
  })
})
