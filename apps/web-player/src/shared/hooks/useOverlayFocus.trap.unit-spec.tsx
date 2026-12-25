import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { OverlayHarness } from './useOverlayFocus.fixture'

type KeyInit = { key: string; shiftKey?: boolean }

/** Presses a key on the document; returns whether the overlay prevented its default. */
const press = (init: KeyInit) => !fireEvent.keyDown(document, init)

const openWith = (buttons: number) => {
  render(<OverlayHarness buttons={buttons} isOpen onClose={vi.fn()} />)
  return screen.queryAllByRole('button')
}

describe('useOverlayFocus focus trap', () => {
  it('moves focus into the overlay when it opens', () => {
    const [first] = openWith(3)

    expect(document.activeElement).toBe(first)
  })

  it('opens without error when the overlay has nothing focusable', () => {
    expect(() => openWith(0)).not.toThrow()
  })

  it('wraps Tab from the last element to the first', () => {
    const [first, , last] = openWith(3)
    last.focus()

    expect(press({ key: 'Tab' })).toBe(true)
    expect(document.activeElement).toBe(first)
  })

  it('wraps Shift+Tab from the first element to the last', () => {
    const [first, , last] = openWith(3)
    first.focus()

    expect(press({ key: 'Tab', shiftKey: true })).toBe(true)
    expect(document.activeElement).toBe(last)
  })

  it.each<[string, KeyInit]>([
    ['Tab', { key: 'Tab' }],
    ['Shift+Tab', { key: 'Tab', shiftKey: true }],
  ])('leaves %s inside the overlay to the browser', (_label, init) => {
    const [, middle] = openWith(3)
    middle.focus()

    expect(press(init)).toBe(false)
    expect(document.activeElement).toBe(middle)
  })

  it('leaves Shift+Tab from the last element to the browser', () => {
    const [, , last] = openWith(3)
    last.focus()

    expect(press({ key: 'Tab', shiftKey: true })).toBe(false)
    expect(document.activeElement).toBe(last)
  })

  it('ignores keys other than Tab and Escape', () => {
    const [, , last] = openWith(3)
    last.focus()

    expect(press({ key: 'ArrowDown' })).toBe(false)
    expect(document.activeElement).toBe(last)
  })

  it('keeps focus on the overlay itself when it has nothing focusable', () => {
    openWith(0)

    expect(press({ key: 'Tab' })).toBe(true)
    expect(document.activeElement).toBe(screen.getByTestId('overlay'))
  })
})
