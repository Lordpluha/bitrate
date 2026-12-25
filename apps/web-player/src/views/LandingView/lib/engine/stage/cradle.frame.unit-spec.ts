import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CRADLE, type CradleState, cradleX, stepCradle } from '../cradlePhysics'
import {
  appearance,
  cleanupCradle,
  type Mounted,
  mountCradle,
} from './cradle.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))

afterEach(cleanupCradle)

/** The physics the cradle should have run: each frame advances by the elapsed time, capped at 1/30 s. */
const expectedAfter = (times: number[]) => {
  const s: CradleState = { a: [-0.6, 0, 0, 0, 0], w: [0, 0, 0, 0, 0] }
  let last = 0
  for (const t of times) {
    const dt = Math.min(1 / 30, Math.max(0, t - last))
    last = t
    for (let k = 0; k < 4; k++) stepCradle({ s, dt: dt / 4 })
  }
  return s
}

const expectBallsAt = (m: Mounted, s: CradleState) => {
  m.balls.forEach((ball, i) => {
    expect(ball.position.x).toBeCloseTo(cradleX(s, i), 9)
    expect(ball.position.y).toBeCloseTo(-Math.cos(s.a[i] ?? 0) * CRADLE.len, 9)
    expect(ball.position.z).toBe(0)
  })
}

const run = (m: Mounted, times: number[]) => {
  for (const t of times) m.api.frame(t)
}

describe('createCradle: swinging', () => {
  it('starts each visit with the left ball lifted to the left', () => {
    const m = mountCradle()
    m.api.show(true)
    m.api.frame(0)
    expectBallsAt(m, expectedAfter([0]))
    expect(m.balls[0]?.position.x).toBeLessThan(-2 * CRADLE.gap - 2)
  })

  it('advances the physics by the time between frames', () => {
    const m = mountCradle()
    m.api.show(true)
    const times = [0.01, 0.025, 0.04, 0.05]
    run(m, times)
    expectBallsAt(m, expectedAfter(times))
  })

  it('caps a long pause at one thirtieth of a second', () => {
    const m = mountCradle()
    m.api.show(true)
    run(m, [0.01, 5])
    expectBallsAt(m, expectedAfter([0.01, 5]))
  })

  it('does not run time backwards', () => {
    const m = mountCradle()
    m.api.show(true)
    run(m, [0.02, 0.01])
    expectBallsAt(m, expectedAfter([0.02, 0.01]))
  })

  it('ties every string from its pivot on a crossbar to its ball', () => {
    const m = mountCradle()
    m.api.show(true)
    run(m, [0.02])
    m.strings.forEach((line, k) => {
      const i = Math.floor(k / 2)
      const side = k % 2 ? 1 : -1
      const ball = m.balls[i]?.position
      if (!ball) throw new Error('no ball')
      const pos = line.geometry.getAttribute('position')
      if (!(pos instanceof THREE.BufferAttribute)) throw new Error('no points')
      /* the points live in a Float32Array, so compare at float32 precision */
      expect(pos.getX(0)).toBeCloseTo((i - 2) * CRADLE.gap, 5)
      expect(pos.getY(0)).toBe(0)
      expect(pos.getZ(0)).toBeCloseTo(side * 0.9, 5)
      expect(pos.getX(1)).toBeCloseTo(ball.x, 5)
      expect(pos.getY(1)).toBeCloseTo(ball.y + 0.9, 5)
      expect(pos.getZ(1)).toBeCloseTo(ball.z, 5)
      expect(pos.version).toBeGreaterThan(0)
    })
  })

  it('does nothing while hidden', () => {
    const m = mountCradle()
    m.api.frame(0.02)
    expect(m.toWorld).not.toHaveBeenCalled()
    expect(m.balls.every((b) => b.position.lengthSq() === 0)).toBe(true)
  })

  it('restarts from the lifted ball on every show', () => {
    const m = mountCradle()
    m.api.show(true)
    run(m, [0.03, 0.06, 0.09, 0.12])
    m.api.show(true)
    m.api.frame(0.12)
    expectBallsAt(m, expectedAfter([0]))
  })
})

describe('createCradle: size', () => {
  it('scales with the slot width, the board and how far it has sprung in', () => {
    const m = mountCradle()
    m.api.show(true)
    appearance(m).appear = 0.5
    m.api.frame(0)
    expect(m.group.scale.x).toBeCloseTo(0.75, 9)
    expect(m.group.scale.y).toBeCloseTo(0.75, 9)
  })

  it('is drawn smaller on a phone', () => {
    vi.stubGlobal('innerWidth', 400)
    const m = mountCradle()
    m.api.show(true)
    appearance(m).appear = 0.5
    m.api.frame(0)
    expect(m.group.scale.x).toBeCloseTo(0.75 * 0.62, 9)
  })
})
