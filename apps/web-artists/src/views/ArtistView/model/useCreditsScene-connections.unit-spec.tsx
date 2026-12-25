import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  boxes,
  PERSON_0,
  PERSON_1,
  renderScene,
  SCENE,
  setBoxes,
  stubRects,
} from './useCreditsScene.fixture'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

const FRAME_ID = 9
type FrameCallback = (time: number) => void

let frames: FrameCallback[]
let resize: (() => void) | null
let mobile: boolean
const observe = vi.fn()
const disconnect = vi.fn()

class FakeResizeObserver {
  constructor(next: () => void) {
    resize = next
  }
  observe = observe
  disconnect = disconnect
}

function runFrames() {
  const pending = frames
  frames = []
  act(() => {
    for (const callback of pending) callback(0)
  })
}

/** Person 0 sits on the artwork's row; the splits sit just below the artwork. */
const ROW = {
  scene: SCENE,
  'person-0': PERSON_0,
  'person-1': PERSON_1,
  artwork: { x: 110, y: 80, width: 30, height: 60 },
  splits: { x: 115, y: 105, width: 20, height: 20 },
}

beforeEach(() => {
  frames = []
  resize = null
  mobile = false
  setBoxes(ROW)
  stubRects()
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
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
    value: vi.fn(() => ({ matches: mobile })),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('useCreditsScene connections', () => {
  it('measures the selected person, artwork and splits on mount', () => {
    const view = renderScene()
    expect(view.state().connections).toEqual({
      width: 400,
      height: 300,
      paths: [
        {
          id: 'person',
          d: 'M130.00,90.00 C115.00,90.00 115.00,90.00 100.00,90.00',
        },
        {
          id: 'shares',
          d: 'M115.00,120.00 C115.00,102.50 115.00,102.50 115.00,85.00',
        },
      ],
    })
  })

  it('observes the scene and each connected card', () => {
    renderScene()
    const scene = screen.getByTestId('scene')
    expect(observe.mock.calls.map(([element]) => element)).toEqual([
      scene,
      scene.querySelector('[data-credit-person="0"]'),
      scene.querySelector('.artist-credits-artwork'),
      scene.querySelector('.artist-credits-splits'),
    ])
  })

  it('reconnects from the newly selected person', () => {
    const view = renderScene()
    view.select(1)
    expect(view.state().connections?.paths[0]).toEqual({
      id: 'person',
      d: 'M290.00,190.00 C210.00,190.00 210.00,90.00 130.00,90.00',
    })
    expect(disconnect).toHaveBeenCalledTimes(1)
  })

  it('remeasures once per frame after a resize', () => {
    const view = renderScene()
    boxes.scene = { ...SCENE, width: 500 }
    act(() => {
      resize?.()
      resize?.()
    })
    expect(frames).toHaveLength(1)
    expect(view.state().connections?.width).toBe(400)
    runFrames()
    expect(view.state().connections?.width).toBe(500)
    act(() => resize?.())
    expect(frames).toHaveLength(1)
  })

  it('stops observing and cancels the pending frame on unmount', () => {
    const view = renderScene()
    act(() => resize?.())
    view.unmount()
    expect(disconnect).toHaveBeenCalledTimes(1)
    expect(cancelAnimationFrame).toHaveBeenCalledWith(FRAME_ID)
  })

  it('connects through the release stage on narrow screens', () => {
    mobile = true
    setBoxes({ ...ROW, stage: { x: 20, y: 40, width: 100, height: 100 } })
    const view = renderScene(0, { stage: true })
    expect(view.state().connections?.paths.map(({ d }) => d)).toEqual([
      'M90.00,90.00 C100.00,90.00 100.00,70.00 110.00,70.00',
      'M110.00,70.00 C107.50,70.00 107.50,95.00 105.00,95.00',
    ])
  })

  it('falls back to the artwork on narrow screens without a stage', () => {
    mobile = true
    const view = renderScene()
    expect(view.state().connections?.paths[0]?.d).toBe(
      'M130.00,90.00 C115.00,90.00 115.00,90.00 100.00,90.00',
    )
  })
})

describe('useCreditsScene without connections', () => {
  it.each([
    ['person', { person: false }],
    ['artwork', { artwork: false }],
    ['splits', { splits: false }],
  ])('skips measuring when the %s is missing', (_part, parts) => {
    const view = renderScene(0, parts)
    expect(view.state().connections).toBeNull()
    expect(observe).not.toHaveBeenCalled()
  })

  it('skips measuring when the scene is not attached', () => {
    const view = renderScene(0, { attach: false })
    expect(view.state().connections).toBeNull()
    expect(resize).toBeNull()
  })

  it('skips measuring without ResizeObserver support', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const view = renderScene()
    expect(view.state().connections).toBeNull()
  })

  it.each([
    ['width', { ...SCENE, width: 0 }],
    ['height', { ...SCENE, height: 0 }],
  ])('keeps no connections while the scene has no %s', (_side, scene) => {
    setBoxes({ ...ROW, scene })
    const view = renderScene()
    expect(view.state().connections).toBeNull()
    expect(observe).toHaveBeenCalled()
  })
})
