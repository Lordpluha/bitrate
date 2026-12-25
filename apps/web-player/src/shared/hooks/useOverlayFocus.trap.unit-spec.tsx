import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { OverlayHarness } from './useOverlayFocus.fixture'

type KeyInit = { key: string; shiftKey?: boolean }

/** Presses a key on the document; returns whether the overlay prevented its default. */
const press = (init: KeyInit) => !fireEvent.keyDown(document, init)

const button = (index: number) =>
  screen.getByRole('button', { name: `button ${index}` })

/** Opens an overlay with three buttons and returns them in tab order. */
const openWithThree = () => {
  render(<OverlayHarness buttons={3} isOpen onClose={vi.fn()} />)
  return { first: button(0), middle: button(1), last: button(2) }
}

const openEmpty = () => {
  render(<OverlayHarness buttons={0} isOpen onClose={vi.fn()} />)
}

describe('useOverlayFocus focus trap', () => {
  it('moves focus into the overlay when it opens', () => {
    const { first } = openWithThree()

    expect(document.activeElement).toBe(first)
  })

  it('opens without error when the overlay has nothing focusable', () => {
    expect(openEmpty).not.toThrow()
  })

  it('wraps Tab from the last element to the first', () => {
    const { first, last } = openWithThree()
    last.focus()

    expect(press({ key: 'Tab' })).toBe(true)
    expect(document.activeElement).toBe(first)
  })

  it('wraps Shift+Tab from the first element to the last', () => {
    const { first, last } = openWithThree()
    first.focus()

    expect(press({ key: 'Tab', shiftKey: true })).toBe(true)
    expect(document.activeElement).toBe(last)
  })

  it.each<[string, KeyInit]>([
    ['Tab', { key: 'Tab' }],
    ['Shift+Tab', { key: 'Tab', shiftKey: true }],
  ])('leaves %s inside the overlay to the browser', (_label, init) => {
    const { middle } = openWithThree()
    middle.focus()

    expect(press(init)).toBe(false)
    expect(document.activeElement).toBe(middle)
  })

  it('leaves Shift+Tab from the last element to the browser', () => {
    const { last } = openWithThree()
    last.focus()

    expect(press({ key: 'Tab', shiftKey: true })).toBe(false)
    expect(document.activeElement).toBe(last)
  })

  it('ignores keys other than Tab and Escape', () => {
    const { last } = openWithThree()
    last.focus()

    expect(press({ key: 'ArrowDown' })).toBe(false)
    expect(document.activeElement).toBe(last)
  })

  it('keeps focus on the overlay itself when it has nothing focusable', () => {
    openEmpty()

    expect(press({ key: 'Tab' })).toBe(true)
    expect(document.activeElement).toBe(screen.getByTestId('overlay'))
  })
})
