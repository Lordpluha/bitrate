import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountPointer } from './pointer'
import {
  type PointerHarness,
  pointerAt,
  pointerHarness,
  tos,
} from './pointer.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./pointer.fixture')
  return { gsap: fakeGsap }
})

let h: PointerHarness

afterEach(() => {
  h.teardown()
})

const HERO = '<div id="heroWin"></div>'

/** Mounts on a 1000×800 window and moves the pointer to (750, 600): nx = ny = 0.25. */
const moveOverHero = (options: Parameters<typeof pointerHarness>[0] = {}) => {
  h = pointerHarness({ markup: HERO, ...options })
  mountPointer(h.ctx)
  pointerAt({ target: window, x: 750, y: 600 })
}

const heroTweens = () => tos.filter((t) => t.target?.id === 'heroWin')

describe('mountPointer: hero window parallax', () => {
  it('tilts the hero window with the pointer', () => {
    moveOverHero()
    expect(heroTweens()).toHaveLength(1)
    const { vars } = heroTweens()[0] ?? { vars: {} }
    expect(vars.rotateY).toBeCloseTo(-3.5)
    expect(vars.rotateX).toBeCloseTo(1.75)
    expect(vars).toMatchObject({ duration: 0.8, overwrite: 'auto' })
  })

  it('rests at its default angle with the pointer in the centre', () => {
    h = pointerHarness({ markup: HERO })
    mountPointer(h.ctx)
    pointerAt({ target: window, x: 500, y: 400 })
    expect(heroTweens()[0]?.vars).toMatchObject({ rotateY: -5, rotateX: 3 })
  })

  it('does nothing on a page without a hero window', () => {
    h = pointerHarness()
    mountPointer(h.ctx)
    pointerAt({ target: window, x: 750, y: 600 })
    expect(tos).toHaveLength(0)
  })

  it('leaves the window alone while another scene is on screen', () => {
    moveOverHero({ scenes: ['about'] })
    expect(tos).toHaveLength(0)
  })

  it('leaves the window alone while a scene change runs', () => {
    h = pointerHarness({ markup: HERO })
    h.ctx.state.animating = true
    mountPointer(h.ctx)
    pointerAt({ target: window, x: 750, y: 600 })
    expect(tos).toHaveLength(0)
  })

  it('leaves the window alone on a mobile-width screen', () => {
    moveOverHero({ width: 800 })
    expect(tos).toHaveLength(0)
  })

  it('keeps later pointer subscribers running when no scene matches the index', () => {
    h = pointerHarness({ markup: HERO, scenes: [] })
    mountPointer(h.ctx)
    const later = vi.fn()
    h.ctx.pointer.listen(later)
    pointerAt({ target: window, x: 750, y: 600 })
    expect(later).toHaveBeenCalledTimes(1)
    expect(tos).toHaveLength(0)
  })
})
