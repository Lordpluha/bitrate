import { motionReduced } from '@shared/lib/motion'
import { renderHook } from '@testing-library/react'
import type { RefObject } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useContainerScrollFlatten } from './landingInteractions'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

const FRAME_ID = 7

type FrameCallback = (time: number) => void

let frames: FrameCallback[]
let element: HTMLElement
let top: number

function makeElement() {
  const node = document.createElement('div')
  vi.spyOn(node, 'getBoundingClientRect').mockImplementation(
    () => ({ top }) as DOMRect,
  )
  return node
}

function mount(ref: RefObject<HTMLElement | null> = { current: element }) {
  return renderHook((props) => useContainerScrollFlatten(props), {
    initialProps: ref,
  })
}

function flatten(node: HTMLElement = element) {
  return node.style.getPropertyValue('--scroll-flatten')
}

function viewport(height: number) {
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    writable: true,
    value: height,
  })
}

function runFrames() {
  const pending = frames
  frames = []
  for (const callback of pending) callback(0)
}

beforeEach(() => {
  frames = []
  top = 410
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameCallback) => {
      frames.push(callback)
      return FRAME_ID
    }),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: false })),
  })
  viewport(1000)
  element = makeElement()
})

afterEach(() => {
  vi.mocked(motionReduced).mockReturnValue(false)
  Reflect.deleteProperty(window, 'matchMedia')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useContainerScrollFlatten on mount', () => {
  it('interpolates between 64% and 18% of the viewport', () => {
    mount()
    expect(flatten()).toBe('0.500')
  })

  it('clamps to fully flat above the end line and fully tilted below the start', () => {
    top = -1000
    mount()
    expect(flatten()).toBe('1.000')
    top = 2000
    const other = makeElement()
    mount({ current: other })
    expect(flatten(other)).toBe('0.000')
  })

  it('assumes a 900px viewport when the height is unknown', () => {
    viewport(0)
    top = 369
    mount()
    expect(flatten()).toBe('0.500')
  })

  it('stays flat without animating when motion is reduced', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    const addListener = vi.spyOn(window, 'addEventListener')
    mount()
    expect(flatten()).toBe('1')
    expect(addListener).not.toHaveBeenCalledWith(
      'scroll',
      expect.any(Function),
      expect.anything(),
    )
  })

  it('does nothing without an element', () => {
    const addListener = vi.spyOn(window, 'addEventListener')
    expect(() => mount({ current: null })).not.toThrow()
    expect(addListener).not.toHaveBeenCalledWith(
      'scroll',
      expect.any(Function),
      expect.anything(),
    )
  })

  it('listens passively to scroll and resize', () => {
    const addListener = vi.spyOn(window, 'addEventListener')
    mount()
    const onScroll = addListener.mock.calls.find(([type]) => type === 'scroll')
    expect(onScroll?.[2]).toEqual({ passive: true })
    const onResize = addListener.mock.calls.find(([type]) => type === 'resize')
    expect(onResize?.[2]).toEqual({ passive: true })
  })
})

describe('useContainerScrollFlatten while scrolling', () => {
  it('recomputes once per animation frame', () => {
    mount()
    top = 180
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1)
    expect(flatten()).toBe('0.500')
    runFrames()
    expect(flatten()).toBe('1.000')
    window.dispatchEvent(new Event('resize'))
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2)
  })

  it('skips the frame when the element is gone', () => {
    const ref: RefObject<HTMLElement | null> = { current: element }
    mount(ref)
    ref.current = null
    window.dispatchEvent(new Event('scroll'))
    expect(() => runFrames()).not.toThrow()
  })

  it('follows a new ref', () => {
    const { rerender } = mount()
    const other = makeElement()
    rerender({ current: other })
    expect(flatten(other)).toBe('0.500')
  })

  it('cancels the pending frame on unmount', () => {
    const { unmount } = mount()
    window.dispatchEvent(new Event('scroll'))
    unmount()
    expect(cancelAnimationFrame).toHaveBeenCalledWith(FRAME_ID)
  })

  it('stops listening on unmount and cancels nothing when idle', () => {
    const { unmount } = mount()
    unmount()
    expect(cancelAnimationFrame).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('resize'))
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })
})
