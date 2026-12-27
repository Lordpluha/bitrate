import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

interface Environment {
  finePointer: boolean
  reducedMotion: boolean
}

export const env: Environment = { finePointer: true, reducedMotion: false }
let frames: Map<number, FrameRequestCallback>
let nextFrame: number
export const cancelFrame = vi.fn((id: number) => {
  frames.delete(id)
})

/** Runs every animation frame the hook has asked for. */
export function flushFrames() {
  const pending = [...frames.values()]
  frames.clear()
  for (const callback of pending) callback(0)
}

/** A workspace panel with a child to point at, placed at `box`. */
export function panel(box = { left: 10, top: 20 }) {
  const element = document.createElement('section')
  element.className = 'artist-release-workspace-panel'
  const child = document.createElement('p')
  element.append(child)
  document.body.append(element)
  const rect: DOMRect = {
    x: box.left,
    y: box.top,
    left: box.left,
    top: box.top,
    right: box.left + 100,
    bottom: box.top + 100,
    width: 100,
    height: 100,
    toJSON: () => ({}),
  }
  element.getBoundingClientRect = () => rect
  return { element, child }
}

/** Dispatches a bubbling pointer move; jsdom has no real PointerEvent fields. */
export function pointerMove(
  target: EventTarget,
  clientX = 50,
  clientY = 70,
  pointerType = 'mouse',
) {
  const event = new Event('pointermove', { bubbles: true })
  Object.defineProperties(event, {
    pointerType: { value: pointerType },
    clientX: { value: clientX },
    clientY: { value: clientY },
  })
  target.dispatchEvent(event)
}

/** Stubs media queries and animation frames for each test, and cleans up after it. */
export function installSpotlightStubs() {
  beforeEach(() => {
    env.finePointer = true
    env.reducedMotion = false
    frames = new Map()
    nextFrame = 1
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('pointer')
          ? env.finePointer
          : env.reducedMotion,
      })),
    )
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((callback: FrameRequestCallback) => {
        const id = nextFrame++
        frames.set(id, callback)
        return id
      }),
    )
    vi.stubGlobal('cancelAnimationFrame', cancelFrame)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    cancelFrame.mockClear()
    document.body.innerHTML = ''
  })
}
