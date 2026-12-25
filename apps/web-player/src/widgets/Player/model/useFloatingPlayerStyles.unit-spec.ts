import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useFloatingPlayerStyles } from './useFloatingPlayerStyles'

type TargetWindow = Window & { closed: boolean }

const createTargetWindow = (closed = false): TargetWindow => {
  const targetDocument = document.implementation.createHTMLDocument('pip')
  return { closed, document: targetDocument } as TargetWindow
}

const targetStyles = (target: Window) =>
  Array.from(target.document.head.querySelectorAll('style, link'))

describe('useFloatingPlayerStyles', () => {
  beforeEach(() => {
    document.documentElement.className = 'dark theme-neutral'
    document.head.innerHTML =
      '<style>.a{color:red}</style><link rel="stylesheet" href="/app.css"><link rel="icon" href="/favicon.ico">'
  })
  afterEach(() => {
    document.documentElement.className = ''
    document.head.innerHTML = ''
  })

  it('copies the theme class and the stylesheets into an open window', () => {
    const target = createTargetWindow()

    renderHook(() => useFloatingPlayerStyles(target))

    expect(target.document.documentElement.className).toBe('dark theme-neutral')
    const copied = targetStyles(target)
    expect(copied).toHaveLength(2)
    expect(copied[0]?.textContent).toBe('.a{color:red}')
    expect(copied[1]?.getAttribute('href')).toBe('/app.css')
    expect(document.head.querySelectorAll('style, link')).toHaveLength(3)
  })

  it('removes the copied stylesheets on unmount', () => {
    const target = createTargetWindow()
    const { unmount } = renderHook(() => useFloatingPlayerStyles(target))

    unmount()

    expect(targetStyles(target)).toHaveLength(0)
    expect(document.head.querySelectorAll('style, link')).toHaveLength(3)
  })

  it('leaves a closed window untouched', () => {
    const target = createTargetWindow(true)

    renderHook(() => useFloatingPlayerStyles(target))

    expect(target.document.documentElement.className).toBe('')
    expect(targetStyles(target)).toHaveLength(0)
  })

  it('does nothing without a window', () => {
    expect(() => renderHook(() => useFloatingPlayerStyles(null))).not.toThrow()
  })

  it('moves the stylesheets when the target window changes', () => {
    const first = createTargetWindow()
    const second = createTargetWindow()
    const { rerender } = renderHook(
      ({ target }) => useFloatingPlayerStyles(target),
      { initialProps: { target: first } },
    )

    rerender({ target: second })

    expect(targetStyles(first)).toHaveLength(0)
    expect(targetStyles(second)).toHaveLength(2)
  })
})
