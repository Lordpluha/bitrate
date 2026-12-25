import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFloatingPlayerWindow } from './useFloatingPlayerWindow'
import { createFakeFloatingWindow } from './useFloatingPlayerWindow.fixture'

type RequestWindow = (options?: {
  height?: number
  width?: number
}) => Promise<Window>

describe('useFloatingPlayerWindow with Document Picture-in-Picture', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('requests a 320x200 picture-in-picture window instead of a popup', async () => {
    const pip = createFakeFloatingWindow()
    const requestWindow = vi.fn<RequestWindow>().mockResolvedValue(pip)
    vi.stubGlobal('documentPictureInPicture', { requestWindow })
    const openSpy = vi.spyOn(window, 'open')
    const { result } = renderHook(() => useFloatingPlayerWindow('Song'))

    await act(() => result.current.open())

    expect(requestWindow).toHaveBeenCalledWith({ height: 200, width: 320 })
    expect(openSpy).not.toHaveBeenCalled()
    expect(result.current.targetWindow).toBe(pip)
  })
})
