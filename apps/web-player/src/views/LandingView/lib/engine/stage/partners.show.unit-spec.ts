import { gsap } from 'gsap'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildPartners,
  cleanupPartners,
  FakeResizeObserver,
} from './partners.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))
vi.mock('../physics')

afterEach(cleanupPartners)

/** The vars of the last `gsap.to` call. */
const lastVars = () => {
  const vars: unknown = vi.mocked(gsap.to).mock.lastCall?.[1]
  if (typeof vars !== 'object' || vars === null) throw new Error('no tween')
  const appear: unknown = Reflect.get(vars, 'appear')
  const done: unknown = Reflect.get(vars, 'onComplete')
  return {
    appear,
    complete: () => {
      if (typeof done === 'function') done()
    },
  }
}

describe('createPartners: show', () => {
  it('shows the group and tweens the spheres in from nothing', () => {
    const { api, pz, group } = buildPartners()
    pz.appear = 0.7
    api.show(true)
    expect(group.visible).toBe(true)
    expect(pz.appear).toBe(0)
    expect(gsap.killTweensOf).toHaveBeenCalledWith(pz)
    expect(gsap.to).toHaveBeenCalledWith(pz, {
      appear: 1,
      duration: 1.2,
      delay: 0.3,
      ease: 'expo.out',
    })
  })

  it('scatters the spheres back to the edges every time it is shown', () => {
    const { api, balls } = buildPartners()
    api.show(true)
    api.frame(0)
    const start = balls.map((b) => b.position.clone())
    api.frame(0.03)
    const moved = balls.map((b, i) =>
      b.position.distanceTo(start[i] ?? b.position),
    )
    expect(Math.min(...moved)).toBeGreaterThan(0.01)
    api.show(true)
    api.frame(0)
    balls.forEach((b, i) => {
      expect(b.position.distanceTo(start[i] ?? b.position)).toBeLessThan(1e-12)
    })
  })

  it('shrinks the spheres away and hides the group only when that tween completes', () => {
    const { api, pz, group } = buildPartners()
    api.show(true)
    api.show(false)
    expect(gsap.killTweensOf).toHaveBeenCalledTimes(2)
    const vars = lastVars()
    expect(vars.appear).toBe(0)
    expect(group.visible).toBe(true)
    vars.complete()
    expect(group.visible).toBe(false)
    expect(vi.mocked(gsap.to).mock.lastCall?.[0]).toBe(pz)
  })
})

describe('createPartners: frame and placement', () => {
  it('does nothing while hidden', () => {
    const { api, balls, group } = buildPartners()
    api.frame(0.03)
    expect(balls[0]?.position.toArray()).toEqual([0, 0, 0])
    expect(group.scale.x).toBe(1)
  })

  it('centres the group on the zone and scales it by zone, board and appearance', () => {
    const { api, pz, group } = buildPartners({
      box: { left: 100, top: 50, width: 400, height: 300 },
      board: { k: 0.02, ox: 0, oy: 0, s: 1 },
      toWorld: (sx, sy) => [sx / 10, -sy / 10],
    })
    api.show(true)
    pz.appear = 0.5
    api.frame(0)
    expect(pz.unit).toBeCloseTo(31.25, 10)
    expect(group.position.toArray()).toEqual([30, -20, 0])
    expect(group.scale.x).toBeCloseTo(0.3125, 10)
    expect(group.scale.y).toBeCloseTo(0.3125, 10)
  })

  it('uses the shorter side of the zone for the unit', () => {
    const { api, pz } = buildPartners({
      box: { left: 0, top: 0, width: 192, height: 480 },
    })
    api.show(true)
    api.frame(0)
    expect(pz.unit).toBeCloseTo(20, 10)
  })

  it('keeps the measured zone box until it is measured again', () => {
    const { api, pz, group, rect } = buildPartners({
      box: { left: 0, top: 0, width: 96, height: 96 },
    })
    api.show(true)
    pz.appear = 1
    api.frame(0)
    expect(group.position.toArray()).toEqual([48, 48, 0])
    Object.assign(rect, { left: 100, top: 200 })
    api.frame(0)
    expect(group.position.toArray()).toEqual([48, 48, 0])
    api.measure()
    api.frame(0)
    expect(group.position.toArray()).toEqual([148, 248, 0])
    Object.assign(rect, { left: 0, top: 0, width: 192, height: 192 })
    FakeResizeObserver.last?.callback()
    api.frame(0)
    expect(group.position.toArray()).toEqual([96, 96, 0])
    expect(pz.unit).toBeCloseTo(20, 10)
  })
})
