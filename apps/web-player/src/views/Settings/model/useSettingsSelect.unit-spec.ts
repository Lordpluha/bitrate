import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  asTriggerEvent,
  focusableButton,
  keyEvent,
  renderSettingsSelect,
  stubAnimationFrames,
} from './useSettingsSelect.fixture'

let frames: ReturnType<typeof stubAnimationFrames>

beforeEach(() => {
  frames = stubAnimationFrames()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useSettingsSelect initial state', () => {
  it('starts closed on the selected option with no option refs', () => {
    const { result } = renderSettingsSelect({ selectedIndex: 2 })

    expect(result.current.isOpen).toBe(false)
    expect(result.current.activeIndex).toBe(2)
    expect(result.current.optionRefs.current).toEqual([])
    expect(result.current.listboxId).not.toBe('')
  })
})

describe('useSettingsSelect openAt', () => {
  it('opens and focuses the requested option on the next frame', () => {
    const { result } = renderSettingsSelect()
    const options = [focusableButton(), focusableButton(), focusableButton()]
    result.current.optionRefs.current = options.map(({ button }) => button)

    act(() => result.current.openAt(2))

    expect(result.current.isOpen).toBe(true)
    expect(result.current.activeIndex).toBe(2)
    expect(options[2]?.focus).not.toHaveBeenCalled()
    frames.flush()
    expect(options[2]?.focus).toHaveBeenCalledTimes(1)
    expect(options[0]?.focus).not.toHaveBeenCalled()
  })

  it('wraps a negative index to the last option', () => {
    const { result } = renderSettingsSelect()

    act(() => result.current.openAt(-1))

    expect(result.current.activeIndex).toBe(2)
  })

  it('wraps an index past the end back to the start', () => {
    const { result } = renderSettingsSelect({ selectedIndex: 2 })

    act(() => result.current.openAt(3))

    expect(result.current.activeIndex).toBe(0)
  })

  it('tolerates a missing option element when the frame runs', () => {
    const { result } = renderSettingsSelect()

    act(() => result.current.openAt(1))

    expect(() => frames.flush()).not.toThrow()
  })

  it('opens without moving focus when there are no options', () => {
    const { result } = renderSettingsSelect({
      optionCount: 0,
      selectedIndex: 0,
    })

    act(() => result.current.openAt(1))

    expect(result.current.isOpen).toBe(true)
    expect(result.current.activeIndex).toBe(0)
    expect(frames.pending()).toBe(0)
  })
})

describe('useSettingsSelect close', () => {
  const openWithTrigger = () => {
    const rendered = renderSettingsSelect()
    const trigger = focusableButton()
    rendered.result.current.triggerRef.current = trigger.button
    act(() => rendered.result.current.openAt(1))
    frames.flush()
    return { ...rendered, trigger }
  }

  it('closes without returning focus by default', () => {
    const { result, trigger } = openWithTrigger()

    act(() => result.current.close())
    frames.flush()

    expect(result.current.isOpen).toBe(false)
    expect(trigger.focus).not.toHaveBeenCalled()
  })

  it('returns focus to the trigger on the next frame when asked', () => {
    const { result, trigger } = openWithTrigger()

    act(() => result.current.close(true))

    expect(result.current.isOpen).toBe(false)
    expect(trigger.focus).not.toHaveBeenCalled()
    frames.flush()
    expect(trigger.focus).toHaveBeenCalledTimes(1)
  })

  it('tolerates a missing trigger when restoring focus', () => {
    const { result } = renderSettingsSelect()

    act(() => result.current.close(true))

    expect(() => frames.flush()).not.toThrow()
  })
})

describe('useSettingsSelect trigger keys', () => {
  it('opens on the selected option with ArrowDown', () => {
    const { result } = renderSettingsSelect()
    const event = keyEvent({ key: 'ArrowDown' })

    act(() => result.current.handleTriggerKeyDown(asTriggerEvent(event)))

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.isOpen).toBe(true)
    expect(result.current.activeIndex).toBe(1)
  })

  it('opens on the option above the selection with ArrowUp', () => {
    const { result } = renderSettingsSelect()
    const event = keyEvent({ key: 'ArrowUp' })

    act(() => result.current.handleTriggerKeyDown(asTriggerEvent(event)))

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.isOpen).toBe(true)
    expect(result.current.activeIndex).toBe(0)
  })

  it('ignores other keys', () => {
    const { result } = renderSettingsSelect()
    const event = keyEvent({ key: 'Enter' })

    act(() => result.current.handleTriggerKeyDown(asTriggerEvent(event)))

    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(result.current.isOpen).toBe(false)
  })
})
