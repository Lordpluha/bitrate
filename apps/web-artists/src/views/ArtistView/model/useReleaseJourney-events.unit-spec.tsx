import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isMotionReduced } from '../lib/landingInteractions'
import {
  env,
  installEnv,
  layout,
  renderJourney,
  resetEnv,
} from './useReleaseJourney.fixture'

vi.mock('../lib/landingInteractions', () => ({
  isMotionReduced: vi.fn(() => false),
}))

beforeEach(() => {
  installEnv()
  vi.mocked(isMotionReduced).mockReturnValue(false)
})

afterEach(resetEnv)

function scroll() {
  window.dispatchEvent(new Event('scroll'))
}

describe('useReleaseJourney scrolling', () => {
  it('updates progress on the next frame after a scroll', () => {
    const view = renderJourney()
    expect(view.progress()).toBe('0')
    layout.sectionTop = -590
    scroll()
    expect(env.requestFrame).toHaveBeenCalledTimes(1)
    expect(view.progress()).toBe('0')
    view.run(() => env.frame?.(0))
    expect(view.progress()).toBe('1')
    expect(view.state().activeStep).toBe(2)
  })

  it('requests one frame per burst of scroll events', () => {
    const view = renderJourney()
    scroll()
    scroll()
    expect(env.requestFrame).toHaveBeenCalledTimes(1)
    view.run(() => env.frame?.(0))
    scroll()
    expect(env.requestFrame).toHaveBeenCalledTimes(2)
  })

  it('listens to scroll passively', () => {
    const add = vi.spyOn(window, 'addEventListener')
    renderJourney()
    expect(add).toHaveBeenCalledWith('scroll', expect.any(Function), {
      passive: true,
    })
  })
})

describe('useReleaseJourney re-measuring', () => {
  it('observes the section and the pin for resizes', () => {
    const view = renderJourney()
    expect(env.resizeObserve).toHaveBeenCalledWith(view.section)
    expect(env.resizeObserve).toHaveBeenCalledWith(view.getByTestId('pin'))
  })

  it('re-measures the travel when the layout resizes', () => {
    const view = renderJourney()
    layout.sectionTop = -140
    layout.sectionHeight = 700
    view.run(() => env.resize?.())
    expect(view.progress()).toBe('0.5')
    expect(view.state().activeStep).toBe(1)
  })

  it('stops pinning when reduced motion turns on', () => {
    const view = renderJourney()
    const onChange = env.preferenceAdd.mock.calls[0]?.[1] as () => void
    expect(env.preferenceAdd.mock.calls[0]?.[0]).toBe('change')
    vi.mocked(isMotionReduced).mockReturnValue(true)
    layout.sectionTop = -590
    view.run(onChange)
    scroll()
    view.run(() => env.frame?.(0))
    expect(view.progress()).toBe('0')
    expect(view.state().activeStep).toBe(0)
  })
})

describe('useReleaseJourney visibility', () => {
  it('observes the pin', () => {
    const view = renderJourney()
    expect(env.intersectObserve).toHaveBeenCalledWith(view.getByTestId('pin'))
  })

  it('marks the section visible while the pin intersects', () => {
    const view = renderJourney()
    view.run(() => env.intersect?.([{ isIntersecting: true }]))
    expect(view.section.dataset.visible).toBe('true')
    view.run(() => env.intersect?.([{ isIntersecting: false }]))
    expect(view.section.dataset.visible).toBe('false')
  })

  it('treats an empty entry list as hidden', () => {
    const view = renderJourney()
    view.run(() => env.intersect?.([]))
    expect(view.section.dataset.visible).toBe('false')
  })
})

describe('useReleaseJourney cleanup', () => {
  it('releases every subscription on unmount', () => {
    const view = renderJourney()
    scroll()
    const onChange = env.preferenceAdd.mock.calls[0]?.[1]
    view.unmount()
    expect(env.cancelFrame).toHaveBeenCalledWith(7)
    expect(env.resizeDisconnect).toHaveBeenCalledTimes(1)
    expect(env.intersectDisconnect).toHaveBeenCalledTimes(1)
    expect(env.preferenceRemove).toHaveBeenCalledWith('change', onChange)
  })

  it('ignores scrolling after unmount', () => {
    const view = renderJourney()
    view.unmount()
    scroll()
    expect(env.requestFrame).not.toHaveBeenCalled()
  })
})
