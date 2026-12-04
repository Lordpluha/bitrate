import { act, renderHook } from '@testing-library/react'
import type { MouseEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useTrackContextMenuPosition } from './useTrackContextMenuPosition'

const openAt = (clientX: number, clientY: number) => {
  const { result } = renderHook(() => useTrackContextMenuPosition())
  const event = { clientX, clientY, preventDefault: vi.fn() }
  act(() =>
    result.current.openFromPointer(
      event as unknown as MouseEvent<HTMLFieldSetElement>,
    ),
  )
  return result.current.position
}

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
})
