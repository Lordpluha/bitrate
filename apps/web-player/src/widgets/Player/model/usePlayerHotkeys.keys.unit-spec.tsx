import { usePlayerStore } from '@entities/Player'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  pressKey,
  renderPlayerHotkeys,
  stubScroll,
} from './usePlayerHotkeys.fixture'

describe('usePlayerHotkeys key handling', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset()
    stubScroll(document.documentElement, {
      clientHeight: 500,
      scrollHeight: 500,
      scrollTop: 0,
    })
  })

  it('handles nothing while disabled', () => {
    const { input } = renderPlayerHotkeys({ isEnabled: false })

    const event = pressKey('Space')

    expect(input.onTogglePlay).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })

  it('ignores keys pressed with Alt', () => {
    const { input } = renderPlayerHotkeys()

    pressKey('Space', { altKey: true })
    pressKey('KeyL', { altKey: true })

    expect(input.onTogglePlay).not.toHaveBeenCalled()
    expect(input.onToggleLike).not.toHaveBeenCalled()
  })

  it('toggles playback with Space and keeps the page from scrolling', () => {
    const { input } = renderPlayerHotkeys()

    const event = pressKey('Space')

    expect(input.onTogglePlay).toHaveBeenCalledOnce()
    expect(event.defaultPrevented).toBe(true)
  })

  it('skips tracks with Ctrl or ⌘ and an arrow instead of seeking', () => {
    const { input } = renderPlayerHotkeys()

    const next = pressKey('ArrowRight', { ctrlKey: true })
    const previous = pressKey('ArrowLeft', { metaKey: true })

    expect(input.onNext).toHaveBeenCalledOnce()
    expect(input.onPrevious).toHaveBeenCalledOnce()
    expect(input.onSeek).not.toHaveBeenCalled()
    expect(next.defaultPrevented).toBe(true)
    expect(previous.defaultPrevented).toBe(true)
  })

  it('prevents the default of plain seeking arrows', () => {
    renderPlayerHotkeys()

    expect(pressKey('ArrowRight').defaultPrevented).toBe(true)
    expect(pressKey('ArrowLeft').defaultPrevented).toBe(true)
  })

  it('raises the volume with ArrowUp when the page cannot scroll up', () => {
    renderPlayerHotkeys()

    const event = pressKey('ArrowUp')

    expect(event.defaultPrevented).toBe(true)
    expect(usePlayerStore.getState().volume).toBeCloseTo(0.55)
  })

  it('prevents the default of the + and − volume keys', () => {
    renderPlayerHotkeys()

    expect(pressKey('NumpadAdd').defaultPrevented).toBe(true)
    expect(pressKey('Minus').defaultPrevented).toBe(true)
  })

  it('uses the latest props after a rerender', () => {
    const { input, rerender } = renderPlayerHotkeys()

    rerender({ ...input, currentTime: 50 })
    pressKey('ArrowRight')

    expect(input.onSeek).toHaveBeenCalledWith(55)
  })
})
