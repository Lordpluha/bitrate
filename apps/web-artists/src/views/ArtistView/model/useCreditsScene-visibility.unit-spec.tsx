import { motionReduced } from '@shared/lib/motion'
import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderScene } from './useCreditsScene.fixture'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

type Entry = { isIntersecting: boolean }
type Callback = (entries: Entry[]) => void

let callback: Callback | null
let options: IntersectionObserverInit | undefined
const observe = vi.fn()
const disconnect = vi.fn()

class FakeIntersectionObserver {
  constructor(next: Callback, init?: IntersectionObserverInit) {
    callback = next
    options = init
  }
  observe = observe
  disconnect = disconnect
}

function fire(entries: Entry[]) {
  act(() => callback?.(entries))
}

beforeEach(() => {
  callback = null
  options = undefined
  vi.mocked(motionReduced).mockReturnValue(false)
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: false })),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  Reflect.deleteProperty(window, 'IntersectionObserver')
})

describe('useCreditsScene without IntersectionObserver', () => {
  beforeEach(() => {
    Reflect.deleteProperty(window, 'IntersectionObserver')
  })

  it('enters at once and marks the scene visible', () => {
    const view = renderScene()
    expect(view.state().entered).toBe(true)
    expect(screen.getByTestId('scene').dataset.visible).toBe('true')
  })

  it('does nothing while the scene element is not attached', () => {
    const view = renderScene(0, { attach: false })
    expect(view.state().entered).toBe(false)
    expect(screen.getByTestId('scene').dataset.visible).toBeUndefined()
  })
})

describe('useCreditsScene with IntersectionObserver', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  })

  it('waits for the scene to intersect before entering', () => {
    const view = renderScene()
    expect(view.state().entered).toBe(false)
    expect(observe).toHaveBeenCalledWith(screen.getByTestId('scene'))
    expect(options).toEqual({ threshold: 0.2 })
  })

  it('enters and marks the scene visible once it intersects', () => {
    const view = renderScene()
    fire([{ isIntersecting: true }])
    expect(view.state().entered).toBe(true)
    expect(screen.getByTestId('scene').dataset.visible).toBe('true')
  })

  it('marks the scene hidden without entering when it does not intersect', () => {
    const view = renderScene()
    fire([{ isIntersecting: false }])
    expect(view.state().entered).toBe(false)
    expect(screen.getByTestId('scene').dataset.visible).toBe('false')
  })

  it('treats an empty entry list as hidden', () => {
    const view = renderScene()
    fire([])
    expect(view.state().entered).toBe(false)
    expect(screen.getByTestId('scene').dataset.visible).toBe('false')
  })

  it('keeps the entered state after the scene leaves the viewport', () => {
    const view = renderScene()
    fire([{ isIntersecting: true }])
    fire([{ isIntersecting: false }])
    expect(view.state().entered).toBe(true)
    expect(screen.getByTestId('scene').dataset.visible).toBe('false')
  })

  it('enters immediately when motion is reduced', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    const view = renderScene()
    expect(view.state().entered).toBe(true)
  })

  it('disconnects the observer on unmount', () => {
    const view = renderScene()
    expect(disconnect).not.toHaveBeenCalled()
    view.unmount()
    expect(disconnect).toHaveBeenCalledTimes(1)
  })

  it('observes nothing while the scene element is not attached', () => {
    renderScene(0, { attach: false })
    expect(callback).toBeNull()
    expect(observe).not.toHaveBeenCalled()
  })
})
