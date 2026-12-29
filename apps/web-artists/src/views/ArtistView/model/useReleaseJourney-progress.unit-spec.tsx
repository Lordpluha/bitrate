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

/** Section 1000px, pin 400px: 600px of scroll travel; the pin sticks at 10px. */
function scrolledBy(pixels: number) {
  layout.sectionTop = 10 - pixels
}

describe('useReleaseJourney progress on mount', () => {
  it('maps the scrolled share of the travel to the progress and step', () => {
    scrolledBy(300)
    const view = renderJourney()
    expect(view.progress()).toBe('0.5')
    expect(view.state().activeStep).toBe(1)
  })

  it('starts at the first step before the section is scrolled', () => {
    scrolledBy(60)
    const view = renderJourney()
    expect(view.progress()).toBe('0.1')
    expect(view.state().activeStep).toBe(0)
  })

  it('clamps progress to 0 above the section', () => {
    scrolledBy(-120)
    const view = renderJourney()
    expect(view.progress()).toBe('0')
    expect(view.state().activeStep).toBe(0)
  })

  it('clamps progress to 1 past the section', () => {
    scrolledBy(900)
    const view = renderJourney()
    expect(view.progress()).toBe('1')
    expect(view.state().activeStep).toBe(2)
  })

  it('switches to the middle step exactly at one third', () => {
    layout.sectionHeight = 700
    scrolledBy(100)
    const view = renderJourney()
    expect(view.state().activeStep).toBe(1)
  })

  it('switches to the last step exactly at two thirds', () => {
    layout.sectionHeight = 700
    scrolledBy(200)
    const view = renderJourney()
    expect(view.state().activeStep).toBe(2)
  })

  it('treats a non-numeric sticky top as 0', () => {
    layout.top = 'auto'
    layout.sectionTop = -300
    const view = renderJourney()
    expect(view.progress()).toBe('0.5')
  })

  it('keeps at least one pixel of travel when the pin fills the section', () => {
    layout.pinHeight = 1000
    layout.sectionTop = 9.5
    const view = renderJourney()
    expect(view.progress()).toBe('0.5')
  })
})

describe('useReleaseJourney without a pinned scene', () => {
  it('leaves progress alone when the pin is not sticky', () => {
    layout.position = 'relative'
    scrolledBy(900)
    const view = renderJourney()
    expect(view.progress()).toBe('')
    expect(view.state().activeStep).toBe(0)
  })

  it('leaves progress alone when motion is reduced', () => {
    vi.mocked(isMotionReduced).mockReturnValue(true)
    scrolledBy(900)
    const view = renderJourney()
    expect(view.progress()).toBe('')
    expect(view.state().activeStep).toBe(0)
  })

  it('does nothing without matchMedia', () => {
    Reflect.deleteProperty(window, 'matchMedia')
    scrolledBy(900)
    const view = renderJourney()
    expect(view.progress()).toBe('')
    expect(env.resize).toBeNull()
  })

  it('does nothing while the section is not attached', () => {
    scrolledBy(900)
    const view = renderJourney({ section: false })
    expect(view.progress()).toBe('')
    expect(env.resize).toBeNull()
    expect(env.intersect).toBeNull()
  })

  it('does nothing while the pin is not attached', () => {
    scrolledBy(900)
    const view = renderJourney({ pin: false })
    expect(view.progress()).toBe('')
    expect(view.state().activeStep).toBe(0)
    expect(env.resize).toBeNull()
  })
})
