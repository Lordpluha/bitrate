import { describe, expect, it } from 'vitest'
import { type CradleState, cradleX, stepCradle } from './cradlePhysics'

const rest = (): CradleState => ({ a: [0, 0, 0, 0, 0], w: [0, 0, 0, 0, 0] })

/** Balls 1 and 2 swung towards each other by the same angle, overlapping by 0.38. */
const squeezed = (w1: number, w2: number): CradleState => ({
  a: [0, 0.05, -0.05, 0, 0],
  w: [0, w1, w2, 0, 0],
})

/** A zero step isolates the contact solver from the pendulum motion. */
const touch = (s: CradleState, grab?: { i: number; a: number }) => {
  stepCradle({ s, dt: 0, grab })
  return s
}

describe('stepCradle contacts', () => {
  it('pushes two free overlapping balls apart by the same amount each', () => {
    const s = touch(squeezed(0, 0))
    expect(cradleX(s, 2) - cradleX(s, 1)).toBeCloseTo(2, 6)
    expect(cradleX(s, 1)).toBeCloseTo(-2.02, 6)
    expect(cradleX(s, 2)).toBeCloseTo(-0.02, 6)
  })

  it('makes closing balls trade speeds, losing a little energy in the click', () => {
    const s = touch(squeezed(1, -1))
    expect(s.w[1]).toBeCloseTo(-0.995, 9)
    expect(s.w[2]).toBeCloseTo(0.995, 9)
  })

  it('leaves the speeds of separating balls alone', () => {
    const s = touch(squeezed(-1, 1))
    expect(s.w[1]).toBe(-1)
    expect(s.w[2]).toBe(1)
  })

  it('leaves the speeds of balls moving together alone', () => {
    const s = touch(squeezed(1, 1))
    expect(s.w[1]).toBe(1)
    expect(s.w[2]).toBe(1)
  })

  it('does not click balls that only just touch', () => {
    const s: CradleState = {
      a: [0, 0, Math.asin(-0.04 / 4.2), 0, 0],
      w: [0, 1, 0, 0, 0],
    }
    expect(cradleX(s, 2) - cradleX(s, 1)).toBe(2)
    touch(s)
    expect(s.w[1]).toBe(1)
    expect(s.w[2]).toBe(0)
  })

  it('keeps a held ball in place and stops a neighbour swinging back into it', () => {
    const s: CradleState = { a: [0, 0, 0, 0, 0], w: [0, -1, 0, 0, 0] }
    touch(s, { i: 0, a: 0.3 })
    expect(s.a[0]).toBeCloseTo(0.3, 9)
    expect(s.w[0]).toBe(0)
    expect(s.w[1]).toBe(0)
  })

  it('stops a ball that swings into a held one without moving the held ball', () => {
    const s: CradleState = { a: [0, -0.1, 0, 0, 0], w: [1, 0, 0, 0, 0] }
    touch(s, { i: 1, a: -0.1 })
    expect(s.a[1]).toBeCloseTo(-0.1, 9)
    expect(s.w[0]).toBe(0)
    expect(s.w[1]).toBe(0)
    expect(cradleX(s, 1) - cradleX(s, 0)).toBeCloseTo(2, 6)
  })

  it('relaxes a hard shove through the row by the same amount every frame', () => {
    const s = touch(rest(), { i: 0, a: 0.9 })
    /* regression pin: the solver runs a fixed number of passes per frame */
    expect(cradleX(s, 1)).toBeCloseTo(0.5995, 3)
    expect(cradleX(s, 4)).toBeCloseTo(5.9519, 3)
  })
})
