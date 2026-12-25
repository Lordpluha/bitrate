import { beforeEach, describe, expect, it } from 'vitest'
import { createCanvases } from './canvases'
import {
  type Bar,
  engineContext,
  inScene,
  specCanvas,
} from './canvases.fixture'
import { clearTokenCache, tokenAlpha, tokenSolid } from './palette'

/** A 100×40 CSS canvas is backed at 1.5× resolution. */
const W = 150
const H = 60
const BAR_WIDTH = (W / 7) * 0.64

/** Expected [x, y, height] of the seven bars at t = 0.4. */
const SHORT_BARS = [
  [3.8571, 17.171, 25.658],
  [25.2857, 14.533, 30.934],
  [46.7143, 13.8007, 32.3985],
  [68.1429, 15.2713, 29.4574],
  [89.5714, 18.594, 22.812],
  [111, 22.8469, 14.3062],
  [132.4286, 26.8182, 6.3636],
]
/** Expected [x, y, height, alpha] of the seven tall bars at t = 0.4. */
const TALL_BARS = [
  [3.8571, 32.8327, 27.1673, 0.3764],
  [25.2857, 27.2463, 32.7537, 0.4229],
  [46.7143, 25.6957, 34.3043, 0.4359],
  [68.1429, 28.8098, 31.1902, 0.4099],
  [89.5714, 35.8461, 24.1539, 0.3513],
  [111, 44.8523, 15.1477, 0.2762],
  [132.4286, 53.2621, 6.7379, 0.2061],
]

const expectGeometry = ({
  bar,
  expected,
}: {
  bar: Bar | undefined
  expected: number[]
}) => {
  const [x, y, height] = expected
  expect(bar?.x).toBeCloseTo(x ?? Number.NaN, 3)
  expect(bar?.y).toBeCloseTo(y ?? Number.NaN, 3)
  expect(bar?.width).toBeCloseTo(BAR_WIDTH, 3)
  expect(bar?.height).toBeCloseTo(height ?? Number.NaN, 3)
}

const draw = ({ c, t }: { c: HTMLCanvasElement; t: number }) =>
  createCanvases(engineContext(inScene({ child: c }))).drawSpecs(t)

beforeEach(() => {
  clearTokenCache()
})

describe('createCanvases drawSpecs', () => {
  it('sizes the backing store and paints one bar per data-bars', () => {
    const { c, ctx } = specCanvas({ bars: '7' })
    draw({ c, t: 0.4 })

    expect([c.width, c.height]).toEqual([W, H])
    expect(ctx.clears).toEqual([[0, 0, W, H]])
    expect(ctx.bars).toHaveLength(7)
    SHORT_BARS.forEach((expected, i) => {
      expectGeometry({ bar: ctx.bars[i], expected })
    })
    expect(ctx.bars.map((b) => b.globalAlpha)).toEqual(Array(7).fill(1))
  })

  it('marks every sixth short bar as a beat', () => {
    const { c, ctx } = specCanvas({ bars: '7' })
    draw({ c, t: 0.4 })

    const beat = tokenAlpha({ name: 'magenta-500', alpha: 0.95 })
    const bar = tokenAlpha({ name: 'purple-400', alpha: 0.9 })
    expect(ctx.bars.map((b) => b.fillStyle)).toEqual([
      beat,
      bar,
      bar,
      bar,
      bar,
      bar,
      beat,
    ])
  })

  it('grows tall bars from the bottom in one colour with varying alpha', () => {
    const { c, ctx } = specCanvas({ bars: '7', tall: true })
    draw({ c, t: 0.4 })

    expect(ctx.bars).toHaveLength(7)
    TALL_BARS.forEach((expected, i) => {
      expectGeometry({ bar: ctx.bars[i], expected })
      expect(ctx.bars[i]?.globalAlpha).toBeCloseTo(expected[3] ?? 0, 3)
    })
    const solid = tokenSolid('purple-400')
    expect(ctx.bars.every((b) => b.fillStyle === solid)).toBe(true)
    expect(ctx.globalAlpha).toBe(1)
  })

  it('keeps a silent bar at least two pixels high, centred', () => {
    const { c, ctx } = specCanvas({ bars: '7' })
    /* sin(t·2.1) = −1 here, so the first bar has no level */
    draw({ c, t: (3 * Math.PI) / 4.2 })

    expect(ctx.bars[0]?.height).toBeCloseTo(2, 6)
    expect(ctx.bars[0]?.y).toBeCloseTo((H - 2) / 2, 6)
  })

  it('falls back to 32 bars when data-bars is missing or not a number', () => {
    const missing = specCanvas()
    const invalid = specCanvas({ bars: 'many' })
    draw({ c: missing.c, t: 0 })
    draw({ c: invalid.c, t: 0 })

    expect(missing.ctx.bars).toHaveLength(32)
    expect(invalid.ctx.bars).toHaveLength(32)
  })

  it('leaves the height alone when the width already matches', () => {
    const { c, ctx } = specCanvas({ bars: '7' })
    c.width = W
    c.height = 10
    draw({ c, t: 0 })

    expect(c.height).toBe(10)
    expect(ctx.clears).toEqual([[0, 0, W, H]])
  })
})
