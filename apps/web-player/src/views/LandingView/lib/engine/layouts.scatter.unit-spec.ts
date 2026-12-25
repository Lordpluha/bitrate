import { describe, expect, it } from 'vitest'
import { at, indices, spread } from './layouts.fixture'

/** All values lie within ±`limit` and reach close to both ends. */
const expectJitter = ({
  values,
  limit,
}: {
  values: readonly number[]
  limit: number
}) => {
  const { min, max } = spread(values)
  expect(min).toBeGreaterThanOrEqual(-limit - 0.01)
  expect(max).toBeLessThanOrEqual(limit + 0.01)
  expect(min).toBeLessThan(-limit * 0.9)
  expect(max).toBeGreaterThan(limit * 0.9)
}

describe('social layout', () => {
  const ids = indices()

  it('spreads nine ripples 70px apart from the Online now card', () => {
    for (const i of ids) {
      const [x, y] = at({ scene: 'social', i })
      expect(Math.hypot(x - 213, y - 558)).toBeCloseTo(70 * (1 + (i % 9)), 1)
    }
  })

  it('opens each ripple ±108° towards the right', () => {
    const angles = ids.map((i) => {
      const [x, y] = at({ scene: 'social', i })
      return Math.atan2(y - 558, x - 213)
    })
    expectJitter({ values: angles, limit: Math.PI * 0.6 })
  })

  it('keeps depth within ±10', () => {
    expectJitter({
      values: ids.map((i) => at({ scene: 'social', i })[2]),
      limit: 10,
    })
  })
})

describe('team layout', () => {
  const rain = indices({ to: 1800 })
  const floor = indices({ from: 1800 })

  it('drops rain in 44 columns 20px apart over the pit', () => {
    const columns = new Set<number>()
    for (const i of rain) {
      const column = (at({ scene: 'team', i })[0] - 520) / 20
      expect(Number.isInteger(column)).toBe(true)
      columns.add(column)
    }
    expect(Math.min(...columns)).toBe(0)
    expect(Math.max(...columns)).toBe(43)
  })

  it('fills the pit from 70px to 850px high, ±15 deep', () => {
    const ys = spread(rain.map((i) => at({ scene: 'team', i })[1]))
    expect(ys.min).toBeGreaterThanOrEqual(70)
    expect(ys.min).toBeLessThan(80)
    expect(ys.max).toBeLessThanOrEqual(850)
    expect(ys.max).toBeGreaterThan(840)
    expectJitter({
      values: rain.map((i) => at({ scene: 'team', i })[2]),
      limit: 15,
    })
  })

  it('draws the last quarter as a flat floor line under the pit', () => {
    for (const i of floor) {
      const [, y, z] = at({ scene: 'team', i })
      expect(y).toBe(849)
      expect(z).toBe(0)
    }
    const xs = spread(floor.map((i) => at({ scene: 'team', i })[0]))
    expect(xs.min).toBeGreaterThanOrEqual(520)
    expect(xs.min).toBeLessThan(530)
    expect(xs.max).toBeLessThanOrEqual(1400)
    expect(xs.max).toBeGreaterThan(1390)
    expect(at({ scene: 'team', i: 1799 })[1]).not.toBe(849)
  })
})

describe('faq layout', () => {
  const ids = indices()

  it('lines particles up in six answer rows 92px apart, ±3px thick', () => {
    const offsets = ids.map(
      (i) => at({ scene: 'faq', i })[1] - (236 + (i % 6) * 92),
    )
    expectJitter({ values: offsets, limit: 3 })
  })

  it('runs the rows from 600px to 1380px across, ±15 deep', () => {
    const xs = spread(ids.map((i) => at({ scene: 'faq', i })[0]))
    expect(xs.min).toBeGreaterThanOrEqual(600)
    expect(xs.min).toBeLessThan(610)
    expect(xs.max).toBeLessThanOrEqual(1380)
    expect(xs.max).toBeGreaterThan(1370)
    expectJitter({
      values: ids.map((i) => at({ scene: 'faq', i })[2]),
      limit: 15,
    })
  })
})
