import { describe, expect, it } from 'vitest'
import { containLoose, hasLeftJar, jarBox } from './jar'
import type { PhysicsBall } from './physics'

const ball = (x: number, y: number, vx = 0, vy = 0, r = 40): PhysicsBall => ({
  r,
  p: { x, y, z: 0 },
  v: { x: vx, y: vy, z: 0 },
})

const screen = { width: 1440, height: 900 }

describe('hasLeftJar at the rim', () => {
  it('keeps a ball whose bottom is exactly at the rim inside', () => {
    const jar = jarBox({ w: 880, h: 780 })
    expect(hasLeftJar({ ball: ball(440, jar.top - 40), jar })).toBe(false)
  })
})

describe('containLoose screen edges', () => {
  it('leaves a ball in the middle of the screen untouched', () => {
    const b = ball(200, 300, 300, 0)
    containLoose({ ball: b, ...screen, floor: null })
    expect(b.p.x).toBe(200)
    expect(b.v.x).toBe(300)
  })

  it('bounces off the left edge keeping part of the speed', () => {
    const b = ball(10, 300, -300, 0)
    containLoose({ ball: b, ...screen, floor: null })
    expect(b.p.x).toBe(40)
    expect(b.v.x).toBeCloseTo(120, 6)
  })

  it('does not bounce a ball just touching the left edge', () => {
    const b = ball(40, 300, -300, 0)
    containLoose({ ball: b, ...screen, floor: null })
    expect(b.v.x).toBe(-300)
  })

  it('bounces off the right edge keeping part of the speed', () => {
    const b = ball(1420, 300, 400, 0)
    containLoose({ ball: b, ...screen, floor: null })
    expect(b.p.x).toBe(1400)
    expect(b.v.x).toBeCloseTo(-160, 6)
  })

  it('does not bounce a ball just touching the right edge', () => {
    const b = ball(1400, 300, 300, 0)
    containLoose({ ball: b, ...screen, floor: null })
    expect(b.v.x).toBe(300)
  })
})

describe('containLoose falling and the footer', () => {
  it('reports a ball whose top is exactly at the screen bottom as not gone', () => {
    expect(containLoose({ ball: ball(200, 940), ...screen, floor: null })).toBe(
      false,
    )
  })

  it('leaves a ball above the footer falling freely', () => {
    const b = ball(200, 500, 0, 600)
    expect(containLoose({ ball: b, ...screen, floor: 800 })).toBe(false)
    expect(b.p.y).toBe(500)
    expect(b.v.y).toBe(600)
  })

  it('does not bounce a ball resting exactly on the footer', () => {
    const b = ball(200, 760, 100, 600)
    containLoose({ ball: b, ...screen, floor: 800 })
    expect(b.v).toEqual({ x: 100, y: 600, z: 0 })
  })

  it('bounces a ball sunk slightly into the footer softly, with friction', () => {
    const b = ball(200, 780, 100, 600)
    containLoose({ ball: b, ...screen, floor: 800 })
    expect(b.p.y).toBe(760)
    expect(b.v.y).toBeCloseTo(-192, 6)
    expect(b.v.x).toBeCloseTo(94, 6)
  })
})
