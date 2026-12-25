import { act, renderHook } from '@testing-library/react'
import type { MouseEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useTrackContextMenuPosition } from './useTrackContextMenuPosition'

const openWith = (clientX: number, clientY: number) => {
  const { result } = renderHook(() => useTrackContextMenuPosition())
  const event = { clientX, clientY, preventDefault: vi.fn() }
  act(() =>
    result.current.openFromPointer(
      event as unknown as MouseEvent<HTMLFieldSetElement>,
    ),
  )
  return { event, result }
}

const openAt = (clientX: number, clientY: number) =>
  openWith(clientX, clientY).result.current.position

describe('useTrackContextMenuPosition', () => {
  it('opens where the pointer is', () => {
    expect(openAt(100, 120)).toEqual({ left: 100, top: 120 })
  })

  it('keeps the whole menu above the bottom edge', () => {
    expect(openAt(100, window.innerHeight)?.top).toBe(window.innerHeight - 240)
  })

  it('never opens above the top edge', () => {
    expect(openAt(100, 0)?.top).toBe(8)
  })

  it('keeps the whole menu left of the right edge', () => {
    expect(openAt(window.innerWidth, 100)?.left).toBe(window.innerWidth - 232)
  })

  it('never opens past the left edge', () => {
    expect(openAt(0, 100)?.left).toBe(8)
  })

  it('suppresses the native context menu', () => {
    expect(openWith(100, 120).event.preventDefault).toHaveBeenCalledOnce()
  })

  it('closes an open menu', () => {
    const { result } = openWith(100, 120)
    act(() => result.current.close())
    expect(result.current.position).toBeNull()
  })
})
