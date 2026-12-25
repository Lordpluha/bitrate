import { act, renderHook } from '@testing-library/react'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest'
import { useFloatingPlayerWindow } from './useFloatingPlayerWindow'
import {
  createFakeFloatingWindow,
  type FakeFloatingWindow,
} from './useFloatingPlayerWindow.fixture'

type WindowOpen = (
  url?: string | URL,
  target?: string,
  features?: string,
) => Window | null

let openSpy: Mock<WindowOpen>

const renderWindowHook = (trackTitle?: string) =>
  renderHook(({ title }) => useFloatingPlayerWindow(title), {
    initialProps: { title: trackTitle },
  })

const openWith = async (popup: FakeFloatingWindow | null) => {
  openSpy.mockReturnValueOnce(popup)
  const hook = renderWindowHook('Song')
  await act(() => hook.result.current.open())
  return hook
}

describe('useFloatingPlayerWindow', () => {
  beforeEach(() => {
    openSpy = vi.fn<WindowOpen>()
    vi.spyOn(window, 'open').mockImplementation(openSpy)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('starts without a window', () => {
    expect(renderWindowHook('Song').result.current.targetWindow).toBeNull()
  })

  it('does not open a window without a track', async () => {
    const { result } = renderWindowHook(undefined)

    await act(() => result.current.open())

    expect(openSpy).not.toHaveBeenCalled()
    expect(result.current.targetWindow).toBeNull()
  })

  it('opens a titled popup window', async () => {
    const popup = createFakeFloatingWindow()
    const { result } = await openWith(popup)

    expect(openSpy).toHaveBeenCalledWith(
      '',
      'bitrate-floating-player',
      'popup,width=320,height=200',
    )
    expect(result.current.targetWindow).toBe(popup)
    expect(popup.document.title).toBe('Song - Bitrate')
  })

  it('stays without a window when the popup is blocked', async () => {
    const { result } = await openWith(null)

    expect(result.current.targetWindow).toBeNull()
  })

  it('focuses the open window instead of opening another', async () => {
    const popup = createFakeFloatingWindow()
    const { result } = await openWith(popup)

    await act(() => result.current.open())

    expect(popup.focus).toHaveBeenCalledOnce()
    expect(openSpy).toHaveBeenCalledOnce()
  })

  it('opens a new window when the previous one was closed', async () => {
    const popup = createFakeFloatingWindow()
    const next = createFakeFloatingWindow()
    const { result } = await openWith(popup)
    popup.closed = true
    openSpy.mockReturnValueOnce(next)

    await act(() => result.current.open())

    expect(popup.focus).not.toHaveBeenCalled()
    expect(result.current.targetWindow).toBe(next)
  })

  it('uses the latest track title', async () => {
    const popup = createFakeFloatingWindow()
    openSpy.mockReturnValueOnce(popup)
    const { result, rerender } = renderWindowHook(undefined)
    rerender({ title: 'Later' })

    await act(() => result.current.open())

    expect(popup.document.title).toBe('Later - Bitrate')
  })

  it('forgets the window once it is hidden', async () => {
    const popup = createFakeFloatingWindow()
    const { result } = await openWith(popup)

    expect(popup.listenerOptions()).toEqual({ once: true })
    act(() => popup.firePagehide())

    expect(result.current.targetWindow).toBeNull()
  })

  it('closes the open window', async () => {
    const popup = createFakeFloatingWindow()
    const { result } = await openWith(popup)

    act(() => result.current.close())

    expect(popup.close).toHaveBeenCalledOnce()
    expect(result.current.targetWindow).toBeNull()
  })

  it('only forgets a window that is already closed', async () => {
    const popup = createFakeFloatingWindow()
    const { result } = await openWith(popup)
    popup.closed = true

    act(() => result.current.close())

    expect(popup.close).not.toHaveBeenCalled()
    expect(result.current.targetWindow).toBeNull()
  })

  it('closes safely when nothing is open', () => {
    const { result } = renderWindowHook('Song')

    expect(() => act(() => result.current.close())).not.toThrow()
    expect(result.current.targetWindow).toBeNull()
  })
})
