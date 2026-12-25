import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useSpotlight } from './useSpotlight'
import {
  cancelFrame,
  env,
  flushFrames,
  installSpotlightStubs,
  panel,
  pointerMove,
} from './useSpotlight.fixture'

installSpotlightStubs()

describe('useSpotlight lifecycle', () => {
  it('does nothing without a fine pointer', () => {
    env.finePointer = false
    const { child } = panel()
    renderHook(() => useSpotlight())
    pointerMove(child)
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('listens passively so scrolling is never blocked', () => {
    const listen = vi.spyOn(document, 'addEventListener')
    renderHook(() => useSpotlight())
    expect(listen).toHaveBeenCalledWith('pointermove', expect.any(Function), {
      passive: true,
    })
  })

  it('unmounts cleanly before any panel was lit', () => {
    const { unmount } = renderHook(() => useSpotlight())
    expect(() => unmount()).not.toThrow()
  })

  it('cancels the pending frame and darkens the panel on unmount', () => {
    const { element, child } = panel()
    const { unmount } = renderHook(() => useSpotlight())
    pointerMove(child)
    flushFrames()
    pointerMove(child)
    unmount()
    expect(cancelFrame).toHaveBeenCalledWith(2)
    expect(element.dataset.lit).toBeUndefined()
  })

  it('stops listening to the pointer on unmount', () => {
    const { child } = panel()
    const { unmount } = renderHook(() => useSpotlight())
    pointerMove(child)
    flushFrames()
    unmount()
    pointerMove(child)
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
  })
})
