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
  layout.sectionTop = 50
})

afterEach(resetEnv)

describe('useReleaseJourney selectStep with a pinned scene', () => {
  it('scrolls smoothly to the middle of the chosen step', () => {
    const view = renderJourney()
    view.run(() => view.state().selectStep(1))
    expect(env.scrollTo).toHaveBeenCalledWith({
      top: 540,
      behavior: 'smooth',
    })
    expect(view.state().activeStep).toBe(0)
  })

  it('scrolls to the first and last steps', () => {
    const view = renderJourney()
    view.run(() => view.state().selectStep(0))
    view.run(() => view.state().selectStep(2))
    expect(env.scrollTo.mock.calls.map(([options]) => options.top)).toEqual([
      340, 740,
    ])
  })

  it('treats a non-numeric sticky top as 0', () => {
    layout.top = 'auto'
    const view = renderJourney()
    view.run(() => view.state().selectStep(1))
    expect(env.scrollTo).toHaveBeenCalledWith({
      top: 550,
      behavior: 'smooth',
    })
  })

  it('uses no travel when the pin fills the section', () => {
    layout.pinHeight = 1000
    const view = renderJourney()
    view.run(() => view.state().selectStep(2))
    expect(env.scrollTo).toHaveBeenCalledWith({
      top: 240,
      behavior: 'smooth',
    })
  })
})

describe('useReleaseJourney selectStep without scrolling', () => {
  it('jumps straight to the step when motion is reduced', () => {
    vi.mocked(isMotionReduced).mockReturnValue(true)
    const view = renderJourney()
    view.run(() => view.state().selectStep(2))
    expect(env.scrollTo).not.toHaveBeenCalled()
    expect(view.state().activeStep).toBe(2)
    expect(view.progress()).toBe('1')
  })

  it('jumps straight to the step when the pin is not sticky', () => {
    layout.position = 'static'
    const view = renderJourney()
    view.run(() => view.state().selectStep(1))
    expect(env.scrollTo).not.toHaveBeenCalled()
    expect(view.state().activeStep).toBe(1)
    expect(view.progress()).toBe('0.5')
  })

  it('only sets the step while the section is not attached', () => {
    const view = renderJourney({ section: false })
    view.run(() => view.state().selectStep(2))
    expect(env.scrollTo).not.toHaveBeenCalled()
    expect(view.state().activeStep).toBe(2)
  })

  it('jumps to the step while the pin is not attached', () => {
    const view = renderJourney({ pin: false })
    view.run(() => view.state().selectStep(1))
    expect(env.scrollTo).not.toHaveBeenCalled()
    expect(view.state().activeStep).toBe(1)
    expect(view.progress()).toBe('0.5')
  })
})
