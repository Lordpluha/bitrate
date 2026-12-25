import { motionReduced } from '@shared/lib/motion'
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWorkspacePanelSpotlight } from './landingInteractions'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

const FRAME_ID = 3

type FrameCallback = (time: number) => void

let frames: FrameCallback[]

function finePointer(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches })),
  })
}

function makePanel() {
  const panel = document.createElement('section')
  panel.className = 'artist-release-workspace-panel'
  const child = document.createElement('span')
  panel.append(child)
  document.body.append(panel)
  vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue({
    left: 100,
    top: 50,
  } as DOMRect)
  return { panel, child }
}

function move(target: EventTarget, pointerType = 'mouse') {
  const event = new MouseEvent('pointermove', {
    bubbles: true,
    clientX: 150,
    clientY: 60,
  })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  target.dispatchEvent(event)
}

function runFrames() {
  const pending = frames
  frames = []
  for (const callback of pending) callback(0)
}

beforeEach(() => {
  frames = []
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameCallback) => {
      frames.push(callback)
      return FRAME_ID
    }),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  finePointer(true)
})

afterEach(() => {
  vi.mocked(motionReduced).mockReturnValue(false)
  Reflect.deleteProperty(window, 'matchMedia')
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useWorkspacePanelSpotlight setup', () => {
  it('does not track the pointer without matchMedia', () => {
    Reflect.deleteProperty(window, 'matchMedia')
    renderHook(() => useWorkspacePanelSpotlight())
    move(makePanel().child)
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('does not track a coarse pointer', () => {
    finePointer(false)
    renderHook(() => useWorkspacePanelSpotlight())
    move(makePanel().child)
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('listens passively for pointer moves', () => {
    const addListener = vi.spyOn(document, 'addEventListener')
    renderHook(() => useWorkspacePanelSpotlight())
    const call = addListener.mock.calls.find(([type]) => type === 'pointermove')
    expect(call?.[2]).toEqual({ passive: true })
  })
})

describe('useWorkspacePanelSpotlight tracking', () => {
  it('lights the panel under the mouse at the pointer position', () => {
    renderHook(() => useWorkspacePanelSpotlight())
    const { panel, child } = makePanel()
    move(child)
    runFrames()
    expect(panel.style.getPropertyValue('--spot-x')).toBe('50px')
    expect(panel.style.getPropertyValue('--spot-y')).toBe('10px')
    expect(panel.dataset.lit).toBe('true')
  })

  it('ignores touch pointers', () => {
    renderHook(() => useWorkspacePanelSpotlight())
    move(makePanel().child, 'touch')
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('schedules one frame at a time', () => {
    renderHook(() => useWorkspacePanelSpotlight())
    const { child } = makePanel()
    move(child)
    move(child)
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
    runFrames()
    move(child)
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2)
  })

  it('moves the light from one panel to the next', () => {
    renderHook(() => useWorkspacePanelSpotlight())
    const first = makePanel()
    const second = makePanel()
    move(first.child)
    runFrames()
    move(second.child)
    runFrames()
    expect(first.panel.dataset.lit).toBeUndefined()
    expect(second.panel.dataset.lit).toBe('true')
  })

  it('turns the light off outside any panel', () => {
    renderHook(() => useWorkspacePanelSpotlight())
    const { panel, child } = makePanel()
    move(child)
    runFrames()
    move(document.body)
    runFrames()
    expect(panel.dataset.lit).toBeUndefined()
    move(child)
    runFrames()
    move(document)
    runFrames()
    expect(panel.dataset.lit).toBeUndefined()
  })

  it('keeps the current panel lit but stops tracking when motion becomes reduced', () => {
    renderHook(() => useWorkspacePanelSpotlight())
    const { panel, child } = makePanel()
    move(child)
    runFrames()
    vi.mocked(motionReduced).mockReturnValue(true)
    panel.style.removeProperty('--spot-x')
    move(child)
    runFrames()
    expect(panel.dataset.lit).toBe('true')
    expect(panel.style.getPropertyValue('--spot-x')).toBe('')
  })

  it('does not light a panel when motion is reduced', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    renderHook(() => useWorkspacePanelSpotlight())
    const { panel, child } = makePanel()
    move(child)
    runFrames()
    expect(panel.dataset.lit).toBeUndefined()
  })
})

describe('useWorkspacePanelSpotlight cleanup', () => {
  it('cancels the pending frame and turns the light off', () => {
    const { unmount } = renderHook(() => useWorkspacePanelSpotlight())
    const { panel, child } = makePanel()
    move(child)
    runFrames()
    move(child)
    unmount()
    expect(cancelAnimationFrame).toHaveBeenCalledWith(FRAME_ID)
    expect(panel.dataset.lit).toBeUndefined()
  })

  it('stops listening for pointer moves', () => {
    const { unmount } = renderHook(() => useWorkspacePanelSpotlight())
    unmount()
    move(makePanel().child)
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('unmounts cleanly before anything was lit', () => {
    const { unmount } = renderHook(() => useWorkspacePanelSpotlight())
    expect(() => unmount()).not.toThrow()
  })
})
