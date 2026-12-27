import { fireEvent, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useOverlayFocus } from './useOverlayFocus'
import { OverlayHarness } from './useOverlayFocus.fixture'

describe('useOverlayFocus lifecycle', () => {
  it('closes on Escape and consumes the key', () => {
    const onClose = vi.fn()
    render(<OverlayHarness buttons={1} isOpen onClose={onClose} />)

    const notPrevented = fireEvent.keyDown(document, { key: 'Escape' })

    expect(notPrevented).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('calls the latest onClose after it changes', () => {
    const first = vi.fn()
    const latest = vi.fn()
    const { rerender } = render(
      <OverlayHarness buttons={1} isOpen onClose={first} />,
    )

    rerender(<OverlayHarness buttons={1} isOpen onClose={latest} />)
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(first).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledTimes(1)
  })

  it('stops handling keys and restores focus once closed', () => {
    const onClose = vi.fn()
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    const { rerender } = render(
      <OverlayHarness buttons={1} isOpen onClose={onClose} />,
    )

    rerender(<OverlayHarness buttons={1} isOpen={false} onClose={onClose} />)
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })

  it('does not move focus back to an element that is not an HTML element', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('tabindex', '0')
    document.body.append(svg)
    svg.focus()
    const { rerender } = render(
      <OverlayHarness buttons={1} isOpen onClose={vi.fn()} />,
    )

    rerender(<OverlayHarness buttons={1} isOpen={false} onClose={vi.fn()} />)

    expect(document.activeElement).toBe(screen.getByRole('button'))
    svg.remove()
  })

  it('tolerates an overlay ref that is not attached', () => {
    const { result } = renderHook(() =>
      useOverlayFocus<HTMLDivElement>({ isOpen: true, onClose: vi.fn() }),
    )

    expect(result.current.current).toBeNull()
    expect(fireEvent.keyDown(document, { key: 'Tab' })).toBe(true)
  })
})
