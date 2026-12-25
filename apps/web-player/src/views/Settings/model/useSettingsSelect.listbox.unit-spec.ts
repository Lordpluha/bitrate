import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  asListboxEvent,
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

/** Opens a four-option select with the active option at `activeIndex`. */
const openAt = ({ activeIndex }: { activeIndex: number }) => {
  const rendered = renderSettingsSelect({ optionCount: 4, selectedIndex: 0 })
  const options = [0, 1, 2, 3].map(() => focusableButton())
  const trigger = focusableButton()
  rendered.result.current.optionRefs.current = options.map(
    ({ button }) => button,
  )
  rendered.result.current.triggerRef.current = trigger.button
  act(() => rendered.result.current.openAt(activeIndex))
  frames.flush()
  vi.clearAllMocks()
  return { ...rendered, options, trigger }
}

const press = (
  result: ReturnType<typeof openAt>['result'],
  { key }: { key: string },
) => {
  const event = keyEvent({ key })
  act(() => result.current.handleListboxKeyDown(asListboxEvent(event)))
  return event
}

describe('useSettingsSelect listbox navigation', () => {
  it.each([
    { key: 'ArrowDown', from: 1, to: 2 },
    { key: 'ArrowDown', from: 3, to: 0 },
    { key: 'ArrowUp', from: 2, to: 1 },
    { key: 'ArrowUp', from: 0, to: 3 },
    { key: 'Home', from: 2, to: 0 },
    { key: 'End', from: 1, to: 3 },
  ])('$key moves from $from to $to and focuses it', ({ key, from, to }) => {
    const { result, options } = openAt({ activeIndex: from })

    const event = press(result, { key })

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.activeIndex).toBe(to)
    expect(result.current.isOpen).toBe(true)
    frames.flush()
    expect(options[to]?.focus).toHaveBeenCalledTimes(1)
  })

  it('ignores keys that do not navigate', () => {
    const { result, options, trigger } = openAt({ activeIndex: 1 })

    const event = press(result, { key: 'a' })

    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(result.current.activeIndex).toBe(1)
    expect(result.current.isOpen).toBe(true)
    expect(frames.pending()).toBe(0)
    for (const option of options) expect(option.focus).not.toHaveBeenCalled()
    expect(trigger.focus).not.toHaveBeenCalled()
  })
})

describe('useSettingsSelect listbox Escape', () => {
  it('closes, keeps the active option and returns focus to the trigger', () => {
    const { result, options, trigger } = openAt({ activeIndex: 2 })

    const event = press(result, { key: 'Escape' })

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.isOpen).toBe(false)
    expect(result.current.activeIndex).toBe(2)
    frames.flush()
    expect(trigger.focus).toHaveBeenCalledTimes(1)
    for (const option of options) expect(option.focus).not.toHaveBeenCalled()
  })
})
