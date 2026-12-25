import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWindowWidth } from './useWindowWidth'

const resizeTo = (width: number) => {
  window.innerWidth = width
}

describe('useWindowWidth', () => {
  const originalWidth = window.innerWidth

  beforeEach(() => {
    resizeTo(1024)
  })

  afterEach(() => {
    resizeTo(originalWidth)
    vi.restoreAllMocks()
  })

  it('returns the window width from the first render', () => {
    const renders: number[] = []
    renderHook(() => {
      const width = useWindowWidth()
      renders.push(width)
      return width
    })

    expect(renders[0]).toBe(1024)
  })

  it('picks up a width that changed before the hook subscribed', () => {
    const { result } = renderHook(() => {
      const width = useWindowWidth()
      resizeTo(800)
      return width
    })

    expect(result.current).toBe(800)
  })

  it('follows window resizes', () => {
    const { result } = renderHook(() => useWindowWidth())

    act(() => {
      resizeTo(640)
      window.dispatchEvent(new Event('resize'))
    })

    expect(result.current).toBe(640)
  })

  it('stops listening to resizes once unmounted', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderHook(() => useWindowWidth())
    const handler = add.mock.calls.find(([type]) => type === 'resize')?.[1]

    unmount()

    expect(handler).toBeDefined()
    expect(remove).toHaveBeenCalledWith('resize', handler)
  })
})
