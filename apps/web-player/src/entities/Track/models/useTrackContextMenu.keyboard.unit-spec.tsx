import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  ContextMenuHarness,
  catchWindowErrors,
} from './useTrackContextMenu.fixtures'

const item = (index: number) =>
  screen.getByRole('menuitem', { name: `Item ${index}` })

const press = (key: string) =>
  fireEvent.keyDown(screen.getByRole('menu'), { key })

describe('useTrackContextMenu keyboard navigation', () => {
  it('moves down and wraps from the last item to the first', () => {
    render(<ContextMenuHarness onClose={vi.fn()} />)

    expect(press('ArrowDown')).toBe(false)
    expect(item(1)).toHaveFocus()
    press('ArrowDown')
    press('ArrowDown')
    expect(item(0)).toHaveFocus()
  })

  it('moves up and wraps from the first item to the last', () => {
    render(<ContextMenuHarness onClose={vi.fn()} />)

    expect(press('ArrowUp')).toBe(false)
    expect(item(2)).toHaveFocus()
    press('ArrowUp')
    expect(item(1)).toHaveFocus()
  })

  it('jumps to the last item on End and the first on Home', () => {
    render(<ContextMenuHarness onClose={vi.fn()} />)

    expect(press('End')).toBe(false)
    expect(item(2)).toHaveFocus()
    expect(press('Home')).toBe(false)
    expect(item(0)).toHaveFocus()
  })

  it('leaves other keys and focus alone', () => {
    render(<ContextMenuHarness onClose={vi.fn()} />)

    expect(press('Tab')).toBe(true)
    expect(item(0)).toHaveFocus()
  })

  it('ignores navigation keys in a menu without items', () => {
    render(<ContextMenuHarness itemCount={0} onClose={vi.fn()} />)

    expect(catchWindowErrors(() => press('ArrowDown'))).toEqual([])
  })
})
