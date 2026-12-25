import { renderHook } from '@testing-library/react'
import { vi } from 'vitest'
import {
  type UsePlayerHotkeysInput,
  usePlayerHotkeys,
} from './usePlayerHotkeys'

/** Renders the hotkeys with spy callbacks; overrides change only what a test varies. */
export const renderPlayerHotkeys = (
  overrides: Partial<UsePlayerHotkeysInput> = {},
) => {
  const input: UsePlayerHotkeysInput = {
    currentTime: 30,
    duration: 100,
    isEnabled: true,
    isSingleKeyEnabled: true,
    onNext: vi.fn(),
    onOpenQueue: vi.fn(),
    onPrevious: vi.fn(),
    onSeek: vi.fn(),
    onToggleLike: vi.fn(),
    onTogglePlay: vi.fn(),
    onToggleShuffle: vi.fn(),
    volume: 0.5,
    ...overrides,
  }
  const view = renderHook(
    (props: UsePlayerHotkeysInput) => usePlayerHotkeys(props),
    { initialProps: input },
  )

  return { ...view, input }
}

/** Dispatches a cancelable keydown on `target` (the window by default). */
export const pressKey = (
  code: string,
  init: KeyboardEventInit = {},
  target: EventTarget = window,
) => {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    code,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

type ScrollGeometry = {
  clientHeight: number
  scrollHeight: number
  scrollTop: number
}

/** jsdom has no layout, so scroll geometry is stubbed on the element. */
export const stubScroll = (
  element: Element,
  { clientHeight, scrollHeight, scrollTop }: ScrollGeometry,
) => {
  for (const [key, value] of Object.entries({
    clientHeight,
    scrollHeight,
    scrollTop,
  })) {
    Object.defineProperty(element, key, { configurable: true, value })
  }
}
