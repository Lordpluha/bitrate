import { describe, expect, it } from 'vitest'
import { containInJar, jarBox } from './jar'
import type { PhysicsBall } from './physics'

const ball = (x: number, y: number, vx = 0, vy = 0, r = 40): PhysicsBall => ({
  r,
  p: { x, y, z: 0 },
  v: { x: vx, y: vy, z: 0 },
})

describe('jarBox in a narrow, tall pit', () => {
  it('sizes the jar by the pit width when the width is the tighter fit', () => {
    const jar = jarBox({ w: 351, h: 900 })
    expect(jar.scale).toBeCloseTo(0.5, 6)
    expect(jar.right - jar.left).toBeCloseTo(260, 6)
    expect(jar.left).toBeCloseTo(45.5, 6)
  })
})

describe('containInJar walls', () => {
  /* full-size jar: left 180, right 700, top 164, bottom 764 */
  const jar = jarBox({ w: 880, h: 780 })

  it('leaves a ball in the middle of the jar untouched', () => {
    const b = ball(440, 500, 300, -200)
    containInJar({ ball: b, jar, open: false })
    expect(b.p).toEqual({ x: 440, y: 500, z: 0 })
    expect(b.v).toEqual({ x: 300, y: -200, z: 0 })
  })

  it('ignores the walls for a ball above the rim of an open jar', () => {
    const b = ball(jar.left - 100, jar.top - 50, -300, 0)
    containInJar({ ball: b, jar, open: true })
    expect(b.p.x).toBe(jar.left - 100)
    expect(b.v.x).toBe(-300)
  })

  it('still walls in a ball exactly at the rim of an open jar', () => {
    const b = ball(jar.left, jar.top, -300, 0)
    containInJar({ ball: b, jar, open: true })
    expect(b.p.x).toBe(jar.left + 40)
  })

  it('bounces off the left wall keeping part of the speed', () => {
    const b = ball(jar.left, 500, -300, 0)
    containInJar({ ball: b, jar, open: false })
    expect(b.v.x).toBeCloseTo(120, 6)
  })

  it('does not bounce a ball just touching the left wall', () => {
    const b = ball(jar.left + 40, 500, -300, 0)
    containInJar({ ball: b, jar, open: false })
    expect(b.v.x).toBe(-300)
  })

  it('bounces off the right wall back into the jar', () => {
    const b = ball(jar.right - 30, 500, 300, 0)
    containInJar({ ball: b, jar, open: false })
    expect(b.p.x).toBe(jar.right - 40)
    expect(b.v.x).toBeCloseTo(-120, 6)
  })

  it('does not bounce a ball just touching the right wall', () => {
    const b = ball(jar.right - 40, 500, 300, 0)
    containInJar({ ball: b, jar, open: false })
    expect(b.v.x).toBe(300)
  })

  it('throws a bubble with the right wall moving into it', () => {
    const b = ball(jar.right, 500, 0, 0)
    containInJar({ ball: b, jar, open: false, wall: { x: -900, y: 0 } })
    expect(b.v.x).toBeCloseTo(-1125, 6)
  })
})

describe('containInJar floor and lid', () => {
  const jar = jarBox({ w: 880, h: 780 })

  it('bounces off the floor softly and with friction', () => {
    const b = ball(440, jar.bottom, 100, 500)
    containInJar({ ball: b, jar, open: false })
    expect(b.v.y).toBeCloseTo(-160, 6)
    expect(b.v.x).toBeCloseTo(94, 6)
  })

  it('does not bounce a ball resting exactly on the floor', () => {
    const b = ball(440, jar.bottom - 40, 100, 300)
    containInJar({ ball: b, jar, open: false })
    expect(b.v).toEqual({ x: 100, y: 300, z: 0 })
  })

  it('bounces off the closed lid keeping part of the speed', () => {
    const b = ball(440, jar.top, 0, -800)
    containInJar({ ball: b, jar, open: false })
    expect(b.v.y).toBeCloseTo(320, 6)
  })

  it('does not bounce a ball just touching the closed lid', () => {
    const b = ball(440, jar.top + 40, 0, -300)
    containInJar({ ball: b, jar, open: false })
    expect(b.v.y).toBe(-300)
  })

  it('throws a bubble down with a lid moving into it', () => {
    const b = ball(440, jar.top, 0, 0)
    containInJar({ ball: b, jar, open: false, wall: { x: 0, y: 800 } })
    expect(b.v.y).toBeCloseTo(1000, 6)
  })
})
