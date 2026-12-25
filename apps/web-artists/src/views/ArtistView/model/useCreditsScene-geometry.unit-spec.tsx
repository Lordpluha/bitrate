import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PERSON_0,
  renderScene,
  SCENE,
  setBoxes,
  stubRects,
} from './useCreditsScene.fixture'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

class FakeResizeObserver {
  observe = vi.fn()
  disconnect = vi.fn()
}

beforeEach(() => {
  stubRects()
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 1),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: false })),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function pathsFor(
  artwork: typeof SCENE,
  splits: typeof SCENE,
): string[] | undefined {
  setBoxes({ scene: SCENE, 'person-0': PERSON_0, artwork, splits })
  return renderScene()
    .state()
    .connections?.paths.map(({ d }) => d)
}

describe('useCreditsScene curve geometry', () => {
  it('runs from the right edge to the left edge when the target is slightly right', () => {
    expect(
      pathsFor(
        { x: 110, y: 80, width: 30, height: 60 },
        { x: 115, y: 105, width: 20, height: 20 },
      ),
    ).toEqual([
      'M130.00,90.00 C115.00,90.00 115.00,90.00 100.00,90.00',
      'M115.00,120.00 C115.00,102.50 115.00,102.50 115.00,85.00',
    ])
  })

  it('runs from the left edge and the top edge when the target is slightly left and above', () => {
    expect(
      pathsFor(
        { x: 100, y: 80, width: 30, height: 60 },
        { x: 105, y: 95, width: 20, height: 20 },
      ),
    ).toEqual([
      'M90.00,90.00 C105.00,90.00 105.00,90.00 120.00,90.00',
      'M105.00,60.00 C105.00,77.50 105.00,77.50 105.00,95.00',
    ])
  })

  it('bends vertically when the horizontal and vertical offsets tie', () => {
    expect(
      pathsFor(
        { x: 110, y: 85, width: 30, height: 60 },
        { x: 30, y: 300, width: 20, height: 20 },
      ),
    ).toEqual([
      'M110.00,100.00 C110.00,82.50 115.00,82.50 115.00,65.00',
      'M115.00,125.00 C115.00,202.50 30.00,202.50 30.00,280.00',
    ])
  })
})
