import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { collideBalls } from '../physics'
import { type Built, buildPartners, cleanupPartners } from './partners.fixture'
import { type Body, bodyAt, substep } from './partners.oracle.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))
vi.mock('../physics')

afterEach(() => {
  vi.mocked(collideBalls).mockReset()
  cleanupPartners()
})

/** Builds, shows and settles the spheres on their scatter spots; returns the matching model. */
const shown = () => {
  const b = buildPartners()
  const radii = b.balls.map((m) => m.scale.x)
  b.api.show(true)
  b.api.frame(0)
  const bodies = b.balls.map((m, i) =>
    bodyAt({ position: m.position, r: radii[i] ?? 1, rotation: m.rotation }),
  )
  return { b, bodies }
}

const expectMatches = ({ b, bodies }: { b: Built; bodies: Body[] }) => {
  b.balls.forEach((m, i) => {
    const want = bodies[i]
    if (!want) throw new Error('no body')
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(m.position[axis]).toBeCloseTo(want.p[axis], 9)
      expect(m.scale[axis]).toBeCloseTo(want.scale[axis], 9)
    }
    expect(m.rotation.x).toBeCloseTo(want.rx, 9)
    expect(m.rotation.y).toBeCloseTo(want.ry, 9)
  })
}

describe('createPartners: the scatter', () => {
  it('throws the spheres in from all round a 6.5 x 5.5 ellipse at up to ±2 depth', () => {
    const { b } = shown()
    const ps = b.balls.map((m) => m.position)
    for (const p of ps) {
      expect((p.x / 6.5) ** 2 + (p.y / 5.5) ** 2).toBeCloseTo(1, 9)
      expect(Math.abs(p.z)).toBeLessThanOrEqual(2)
    }
    const quadrants = new Set(ps.map((p) => `${p.x > 0}${p.y > 0}`))
    expect(quadrants.size).toBe(4)
    expect(Math.min(...ps.map((p) => p.z))).toBeLessThan(-1)
    expect(Math.max(...ps.map((p) => p.z))).toBeGreaterThan(1)
  })

  it('squashes the spheres by their throw speed of 4', () => {
    const { b, bodies } = shown()
    b.balls.forEach((m, i) => {
      const r = bodies[i]?.r ?? 0
      expect(m.scale.x).toBeCloseTo(r * 1.024, 9)
      expect(m.scale.y).toBeCloseTo(r / 1.024, 9)
    })
  })
})

describe('createPartners: free motion', () => {
  it('runs a frame as two half steps of spring, drag and rolling', () => {
    const { b, bodies } = shown()
    b.api.frame(0.02)
    substep({ bodies, h: 0.01 })
    substep({ bodies, h: 0.01 })
    expectMatches({ b, bodies })
    b.api.frame(0.03)
    substep({ bodies, h: 0.015 })
    substep({ bodies, h: 0.015 })
    expectMatches({ b, bodies })
  })

  it('caps a long frame at 33 ms', () => {
    const { b, bodies } = shown()
    b.api.frame(0.5)
    substep({ bodies, h: 0.0165 })
    substep({ bodies, h: 0.0165 })
    expectMatches({ b, bodies })
  })

  it('resolves collisions between the 30 spheres in 3D', () => {
    const { b } = shown()
    vi.mocked(collideBalls).mockClear()
    b.api.frame(0.02)
    expect(collideBalls).toHaveBeenCalledTimes(2)
    const arg = vi.mocked(collideBalls).mock.calls[0]?.[0]
    expect(arg?.dims).toBe(3)
    expect(arg?.bounce).toBe(1.5)
    expect(arg?.balls.map((x) => x.p)).toHaveLength(30)
  })

  it('keeps the spheres within ±2.5 of the plane', () => {
    const { b } = shown()
    vi.mocked(collideBalls).mockImplementation(({ balls }) => {
      const [a, c] = balls
      if (a) a.p.z = 10
      if (c) c.p.z = -10
    })
    b.api.frame(0.02)
    expect(b.balls[0]?.position.z).toBe(2.5)
    expect(b.balls[1]?.position.z).toBe(-2.5)
  })
})

describe('createPartners: the pointer', () => {
  it('pushes free spheres off the pointer', () => {
    const { b, bodies } = shown()
    const p2 = b.balls[2]?.position
    if (!p2) throw new Error('no ball')
    const pointer = new THREE.Vector3(p2.x + 0.5, p2.y - 0.2, 0)
    b.pz.pointer = pointer
    b.api.frame(0.02)
    substep({ bodies, h: 0.01, pointer })
    substep({ bodies, h: 0.01, pointer })
    expectMatches({ b, bodies })
  })

  it('leaves a sphere alone when the pointer sits exactly on its centre', () => {
    const { b, bodies } = shown()
    const pointer = b.balls[17]?.position.clone() ?? null
    b.pz.pointer = pointer
    b.api.frame(0.02)
    substep({ bodies, h: 0.01, pointer })
    substep({ bodies, h: 0.01, pointer })
    expectMatches({ b, bodies })
    expect(Number.isFinite(b.balls[17]?.position.x)).toBe(true)
  })

  it('drags a held sphere towards the pointer, flattening its depth and capping its squash at 12%', () => {
    const { b, bodies } = shown()
    const c = b.balls[2]?.position
    if (!c) throw new Error('no ball')
    b.fire({ type: 'pointerdown', at: { x: c.x, y: c.y } })
    b.fire({ type: 'pointermove', at: { x: 0, y: 1 } })
    const pointer = b.pz.pointer
    b.api.frame(0.02)
    substep({ bodies, h: 0.01, pointer, held: bodies[2] })
    substep({ bodies, h: 0.01, pointer, held: bodies[2] })
    expectMatches({ b, bodies })
  })
})
