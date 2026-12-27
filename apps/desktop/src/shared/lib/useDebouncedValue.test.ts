import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

type ProbeProps = { value: string; delayMs: number }

const seen: { value?: string } = {}

const Probe = ({ value, delayMs }: ProbeProps) => {
  seen.value = useDebouncedValue(value, delayMs)
  return null
}

let root: Root | undefined

const render = (props: ProbeProps) => {
  root ??= createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe, props)))
}

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  seen.value = undefined
  vi.useRealTimers()
})

describe('useDebouncedValue', () => {
  it('starts with the first value', () => {
    render({ value: 'a', delayMs: 300 })
    expect(seen.value).toBe('a')
  })

  it('settles on a new value only after the delay', () => {
    render({ value: 'a', delayMs: 300 })
    render({ value: 'ab', delayMs: 300 })

    advance(299)
    expect(seen.value).toBe('a')

    advance(1)
    expect(seen.value).toBe('ab')
  })

  it('restarts the wait while the value keeps changing', () => {
    render({ value: 'a', delayMs: 300 })
    render({ value: 'ab', delayMs: 300 })
    advance(200)
    render({ value: 'abc', delayMs: 300 })
    advance(200)

    expect(seen.value).toBe('a')

    advance(100)
    expect(seen.value).toBe('abc')
  })

  it('never settles on a value that was replaced before its delay ran out', () => {
    render({ value: 'a', delayMs: 300 })
    render({ value: 'ab', delayMs: 300 })
    advance(200)
    render({ value: 'abc', delayMs: 300 })

    const settled: Array<string | undefined> = []
    for (let step = 0; step < 300; step += 10) {
      advance(10)
      settled.push(seen.value)
    }

    expect(settled).not.toContain('ab')
  })
})
