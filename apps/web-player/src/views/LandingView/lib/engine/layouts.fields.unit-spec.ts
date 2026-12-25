import { describe, expect, it } from 'vitest'
import { BOARD } from './context'
import { createLayouts, FIELD_COUNT } from './layouts'
import { at, EPS, indices, spread } from './layouts.fixture'

describe('layout buffers', () => {
  it('stores x, y and depth of every particle as finite numbers', () => {
    for (const layout of Object.values(createLayouts())) {
      expect(layout).toHaveLength(FIELD_COUNT * 3)
      expect(layout.every(Number.isFinite)).toBe(true)
    }
  })
})

/** Height of spectrum bar `bar`: two slow sines over a 160px ceiling. */
const barHeight = (bar: number) =>
  (Math.sin(bar * 0.45) * 0.5 + 0.5) *
  (Math.sin(bar * 0.13 + 1) * 0.4 + 0.6) *
  160

describe('loop layout', () => {
  const spectrum = indices({ to: 1680 })
  const signal = indices({ from: 1680 })

  it('stands 72 bars along the floor, each below its spectrum height', () => {
    const reach = new Map<number, number>()
    for (const i of spectrum) {
      const [x, y] = at({ scene: 'loop', i })
      const bar = i % 72
      expect(x).toBeCloseTo(40 + bar * 19.5, 2)
      const lift = 884 - y
      expect(lift).toBeGreaterThanOrEqual(-EPS)
      expect(lift).toBeLessThanOrEqual(barHeight(bar) + EPS)
      reach.set(bar, Math.max(reach.get(bar) ?? 0, lift))
    }
    for (const [bar, lift] of reach) {
      expect(lift).toBeGreaterThanOrEqual(barHeight(bar) * 0.6)
    }
  })

  it('jitters the bars within ±20 of depth', () => {
    const { min, max } = spread(
      spectrum.map((i) => at({ scene: 'loop', i })[2]),
    )
    expect(min).toBeGreaterThanOrEqual(-20)
    expect(max).toBeLessThanOrEqual(20)
    expect(min).toBeLessThan(-19)
    expect(max).toBeGreaterThan(19)
  })

  it('draws the rest as a gentle signal wave across the whole board', () => {
    for (const i of signal) {
      const [x, y] = at({ scene: 'loop', i })
      expect(y).toBeCloseTo(230 + Math.sin(x * 0.02) * 12, 1)
    }
    const xs = spread(signal.map((i) => at({ scene: 'loop', i })[0]))
    expect(xs.min).toBeGreaterThanOrEqual(0)
    expect(xs.min).toBeLessThan(20)
    expect(xs.max).toBeLessThan(BOARD.width)
    expect(xs.max).toBeGreaterThan(BOARD.width - 20)
    const zs = spread(signal.map((i) => at({ scene: 'loop', i })[2]))
    expect(zs.min).toBeGreaterThanOrEqual(-30)
    expect(zs.max).toBeLessThanOrEqual(30)
    expect(zs.min).toBeLessThan(-28)
    expect(zs.max).toBeGreaterThan(28)
  })

  it('switches from the spectrum to the wave exactly at 70% of the field', () => {
    expect(at({ scene: 'loop', i: 1679 })[1]).toBeGreaterThan(700)
    expect(at({ scene: 'loop', i: 1680 })[1]).toBeLessThan(250)
  })
})

describe('rules layout', () => {
  it('lays a 64-column floor grid that recedes 26 deep per 5px row', () => {
    for (const i of indices()) {
      const [x, y, z] = at({ scene: 'rules', i })
      const col = i % 64
      const row = Math.floor(i / 64)
      expect(x).toBeCloseTo((col * BOARD.width) / 63, 2)
      expect(y).toBe(650 + row * 5)
      expect(z).toBe(-900 + row * 26)
    }
  })

  it('spans the board from edge to edge', () => {
    expect(at({ scene: 'rules', i: 0 })).toEqual([0, 650, -900])
    expect(at({ scene: 'rules', i: 63 })[0]).toBeCloseTo(BOARD.width, 2)
    expect(at({ scene: 'rules', i: 64 })).toEqual([0, 655, -874])
  })
})
