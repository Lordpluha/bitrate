import { usePlayerStore } from '@entities/Player'
import { beforeEach, describe, expect, it } from 'vitest'
import { pressKey, renderPlayerHotkeys } from './usePlayerHotkeys.fixture'

describe('usePlayerHotkeys single-key shortcuts', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset()
  })

  it('mutes an audible player with M', () => {
    renderPlayerHotkeys({ volume: 0.5 })

    const event = pressKey('KeyM')

    expect(event.defaultPrevented).toBe(true)
    expect(usePlayerStore.getState().volume).toBe(0)
  })

  it('unmutes a silent player to half volume with M', () => {
    usePlayerStore.getState().setVolume(0)
    renderPlayerHotkeys({ volume: 0 })

    pressKey('KeyM')

    expect(usePlayerStore.getState().volume).toBe(0.5)
  })

  it('cycles the repeat mode with R', () => {
    renderPlayerHotkeys()

    const event = pressKey('KeyR')

    expect(event.defaultPrevented).toBe(true)
    expect(usePlayerStore.getState().repeatMode).toBe('all')
  })

  it('prevents the default of S, L and Q', () => {
    renderPlayerHotkeys()

    expect(pressKey('KeyS').defaultPrevented).toBe(true)
    expect(pressKey('KeyL').defaultPrevented).toBe(true)
    expect(pressKey('KeyQ').defaultPrevented).toBe(true)
  })

  it('ignores letters pressed with Shift', () => {
    const { input } = renderPlayerHotkeys()

    const event = pressKey('KeyL', { shiftKey: true })
    pressKey('KeyQ', { shiftKey: true })

    expect(input.onToggleLike).not.toHaveBeenCalled()
    expect(input.onOpenQueue).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })

  it('leaves unbound keys alone', () => {
    const { input } = renderPlayerHotkeys()

    const event = pressKey('KeyZ')

    expect(input.onOpenQueue).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })
})
