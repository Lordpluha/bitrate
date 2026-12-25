import { fireEvent, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useTrackContextMenu } from './useTrackContextMenu'
import {
  ContextMenuHarness,
  catchWindowErrors,
} from './useTrackContextMenu.fixtures'

describe('useTrackContextMenu closing', () => {
  it('focuses the first item when the menu opens', () => {
    render(<ContextMenuHarness onClose={vi.fn()} />)

    expect(screen.getByRole('menuitem', { name: 'Item 0' })).toHaveFocus()
  })

  it('opens without a mounted menu or without items', () => {
    expect(
      catchWindowErrors(() => renderHook(() => useTrackContextMenu(vi.fn()))),
    ).toEqual([])
    expect(
      catchWindowErrors(() =>
        render(<ContextMenuHarness itemCount={0} onClose={vi.fn()} />),
      ),
    ).toEqual([])
  })

  it('closes on Escape but not on other keys', () => {
    const onClose = vi.fn()
    render(<ContextMenuHarness onClose={onClose} />)

    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes on a pointer press anywhere and when the window loses focus', () => {
    const onClose = vi.fn()
    render(<ContextMenuHarness onClose={onClose} />)

    fireEvent.pointerDown(window)
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.blur(window)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('stops listening once the menu is gone', () => {
    const onClose = vi.fn()
    const { unmount } = render(<ContextMenuHarness onClose={onClose} />)
    unmount()

    fireEvent.pointerDown(window)
    fireEvent.blur(window)
    fireEvent.keyDown(window, { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
  })

  it('calls the latest close handler', () => {
    const first = vi.fn()
    const latest = vi.fn()
    const { rerender } = render(<ContextMenuHarness onClose={first} />)
    rerender(<ContextMenuHarness onClose={latest} />)

    fireEvent.keyDown(window, { key: 'Escape' })

    expect(latest).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  it('runs the chosen action and then closes', () => {
    const action = vi.fn()
    const onClose = vi.fn()
    render(<ContextMenuHarness action={action} onClose={onClose} />)

    fireEvent.click(screen.getByRole('menuitem', { name: 'Item 1' }))

    expect(action).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
