import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useSpotlight } from './useSpotlight'
import {
  env,
  flushFrames,
  installSpotlightStubs,
  panel,
  pointerMove,
} from './useSpotlight.fixture'

installSpotlightStubs()

describe('useSpotlight', () => {
  it('lights the panel under the mouse at the pointer position within it', () => {
    const { element, child } = panel()
    renderHook(() => useSpotlight())
    pointerMove(child, 50, 70)
    flushFrames()
    expect(element.dataset.lit).toBe('true')
    expect(element.style.getPropertyValue('--spot-x')).toBe('40px')
    expect(element.style.getPropertyValue('--spot-y')).toBe('50px')
  })

  it('ignores touch and pen pointers', () => {
    const { child } = panel()
    renderHook(() => useSpotlight())
    pointerMove(child, 50, 70, 'touch')
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('handles at most one move per frame', () => {
    const { element, child } = panel()
    renderHook(() => useSpotlight())
    pointerMove(child, 50, 70)
    pointerMove(child, 90, 90)
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
    flushFrames()
    expect(element.style.getPropertyValue('--spot-x')).toBe('40px')
    pointerMove(child, 90, 90)
    flushFrames()
    expect(element.style.getPropertyValue('--spot-x')).toBe('80px')
  })

  it('moves the light from one panel to the next', () => {
    const first = panel()
    const second = panel()
    renderHook(() => useSpotlight())
    pointerMove(first.child)
    flushFrames()
    pointerMove(second.child)
    flushFrames()
    expect(first.element.dataset.lit).toBeUndefined()
    expect(second.element.dataset.lit).toBe('true')
  })

  it('switches the light off when the pointer leaves every panel', () => {
    const { element, child } = panel()
    const outside = document.createElement('div')
    document.body.append(outside)
    renderHook(() => useSpotlight())
    pointerMove(child)
    flushFrames()
    pointerMove(outside)
    flushFrames()
    expect(element.dataset.lit).toBeUndefined()
    pointerMove(document)
    expect(() => flushFrames()).not.toThrow()
  })

  it('keeps panels dark when motion is reduced', () => {
    env.reducedMotion = true
    const { element, child } = panel()
    renderHook(() => useSpotlight())
    pointerMove(child)
    flushFrames()
    expect(element.dataset.lit).toBeUndefined()
    expect(element.style.getPropertyValue('--spot-x')).toBe('')
  })

  it('leaves a lit panel alone when motion becomes reduced over it', () => {
    const { element, child } = panel()
    renderHook(() => useSpotlight())
    pointerMove(child)
    flushFrames()
    env.reducedMotion = true
    pointerMove(child)
    flushFrames()
    expect(element.dataset.lit).toBe('true')
  })
})
