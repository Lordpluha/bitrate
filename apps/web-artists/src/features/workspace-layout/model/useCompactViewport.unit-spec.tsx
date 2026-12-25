import { act, renderHook } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCompactViewport } from './useCompactViewport'

type Listener = () => void

/** A stand-in for `matchMedia` whose match the test flips and announces. */
function stubMediaQuery(initial: boolean) {
  const listeners = new Set<Listener>()
  const list = {
    matches: initial,
    addEventListener: vi.fn((_type: string, listener: Listener) => {
      listeners.add(listener)
    }),
    removeEventListener: vi.fn((_type: string, listener: Listener) => {
      listeners.delete(listener)
    }),
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => list),
  )
  return {
    list,
    listeners,
    change(matches: boolean) {
      list.matches = matches
      for (const listener of listeners) listener()
    },
  }
}

function Probe() {
  return <span>{String(useCompactViewport())}</span>
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useCompactViewport', () => {
  it('is false and harmless when the browser has no matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined)
    const { result, unmount } = renderHook(() => useCompactViewport())
    expect(result.current).toBe(false)
    expect(() => unmount()).not.toThrow()
  })

  it('reads the current match', () => {
    stubMediaQuery(true)
    const { result } = renderHook(() => useCompactViewport())
    expect(result.current).toBe(true)
  })

  it('follows changes of the media query and stops listening on unmount', () => {
    const media = stubMediaQuery(false)
    const { result, unmount } = renderHook(() => useCompactViewport())
    expect(result.current).toBe(false)
    act(() => media.change(true))
    expect(result.current).toBe(true)
    unmount()
    expect(media.listeners.size).toBe(0)
    expect(media.list.removeEventListener).toHaveBeenCalled()
  })

  it('renders false on the server', () => {
    stubMediaQuery(true)
    expect(renderToString(<Probe />)).toBe('<span>false</span>')
  })
})
