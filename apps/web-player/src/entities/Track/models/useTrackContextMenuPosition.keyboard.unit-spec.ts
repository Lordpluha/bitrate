import { act, renderHook } from '@testing-library/react'
import type { KeyboardEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useTrackContextMenuPosition } from './useTrackContextMenuPosition'

type KeyPress = { key: string; shiftKey: boolean }

const press = ({ key, shiftKey }: KeyPress) => {
  const { result } = renderHook(() => useTrackContextMenuPosition())
  const button = document.createElement('button')
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(100, 150, 40, 40),
  )
  const event = {
    currentTarget: button,
    key,
    preventDefault: vi.fn(),
    shiftKey,
  }
  act(() =>
    result.current.openFromKeyboard(
      event as unknown as KeyboardEvent<HTMLButtonElement>,
    ),
  )
  return { event, position: result.current.position }
}

describe('useTrackContextMenuPosition keyboard', () => {
  it('opens next to the button on Shift+F10', () => {
    expect(press({ key: 'F10', shiftKey: true }).position).toEqual({
      left: 124,
      top: 174,
    })
  })

  it('suppresses the native menu on Shift+F10', () => {
    const { event } = press({ key: 'F10', shiftKey: true })
    expect(event.preventDefault).toHaveBeenCalledOnce()
  })

  it.each([
    { key: 'F10', shiftKey: false },
    { key: 'Enter', shiftKey: true },
    { key: 'Enter', shiftKey: false },
  ])('ignores $key with shift=$shiftKey', (keyPress) => {
    const { event, position } = press(keyPress)
    expect(position).toBeNull()
    expect(event.preventDefault).not.toHaveBeenCalled()
  })
})
