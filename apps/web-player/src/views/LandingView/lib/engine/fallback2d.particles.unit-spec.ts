import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountParticles2d } from './fallback2d'
import {
  type Dot,
  DotRecorder,
  engineHarness,
  recordingCanvas,
  stubViewport,
  ticker,
} from './fallback2d.fixture'
import { clearTokenCache } from './palette'

vi.mock('gsap', async () => {
  const { ticker } = await import('./fallback2d.fixture')
  return { gsap: { ticker } }
})

const MAGENTA = 'rgb(255,0,128)'
const BLUE = 'rgb(0,64,255)'
const PURPLE = 'rgb(160,96,255)'

/** Expected [index, x, y, radius, fill, alpha] of some dots at t = 2 on a 1000×600 viewport. */
const FRAME_DOTS = [
  [0, 621.4, 297.9, 1.36, MAGENTA, 0.261937],
  [1, 602.18413, 306.008249, 2.208, PURPLE, 0.275333],
  [2, 625.815803, 272.719023, 1.456, PURPLE, 0.186929],
  [3, 655.143926, 321.818248, 2.304, BLUE, 0.484644],
  [5, 683.29422, 272.629289, 2.4, MAGENTA, 0.797823],
  [7, 593.733392, 253.111108, 2.496, PURPLE, 0.458827],
  [519, 652.973435, 724.09796, 1.472, BLUE, 0.480599],
] as const

const expectDot = ({
  dot,
  expected,
}: {
  dot: Dot | undefined
  expected: readonly (number | string)[]
}) => {
  const [, x, y, radius, fill, alpha] = expected
  expect(dot?.x).toBeCloseTo(Number(x), 4)
  expect(dot?.y).toBeCloseTo(Number(y), 4)
  expect(dot?.radius).toBeCloseTo(Number(radius), 6)
  expect(dot?.fillStyle).toBe(fill)
  expect(dot?.globalAlpha).toBeCloseTo(Number(alpha), 5)
  expect(dot?.start).toBe(0)
  expect(dot?.end).toBeCloseTo(Math.PI * 2, 10)
}

/** Every fifth dot is magenta, the rest of every third blue, everything else purple. */
const inkOf = (i: number) =>
  i % 5 === 0 ? MAGENTA : i % 3 === 0 ? BLUE : PURPLE

let h: ReturnType<typeof engineHarness> | undefined

const mount = ({
  reduce = false,
  nx = 0,
  ny = 0,
  dpr = 1,
}: {
  reduce?: boolean
  nx?: number
  ny?: number
  dpr?: number
} = {}) => {
  stubViewport({ width: 1000, height: 600, dpr })
  h = engineHarness({ reduce, nx, ny })
  const recorder = new DotRecorder()
  const canvas = recordingCanvas({ recorder })
  mountParticles2d({ ctx: h.ctx, canvas })
  return { canvas, recorder, harness: h }
}

beforeEach(() => {
  clearTokenCache()
})

afterEach(() => {
  h?.teardown()
  h = undefined
})

describe('mountParticles2d', () => {
  it('does nothing without a 2D context', () => {
    stubViewport({ width: 1000, height: 600, dpr: 1 })
    h = engineHarness()
    const canvas = recordingCanvas({ recorder: null })
    canvas.width = 5

    expect(mountParticles2d({ ctx: h.ctx, canvas })).toBeUndefined()
    expect(canvas.width).toBe(5)
    expect(ticker.fns.size).toBe(0)
  })

  it.each([
    { dpr: 2, scale: 1.5 },
    { dpr: 1.2, scale: 1.2 },
    { dpr: 0, scale: 1 },
  ])(
    'backs the canvas at a pixel ratio of $scale for a device ratio of $dpr',
    ({ dpr, scale }) => {
      const { canvas, recorder } = mount({ dpr })

      expect(canvas.width).toBe(1000 * scale)
      expect(canvas.height).toBe(600 * scale)
      expect(recorder.transforms).toEqual([[scale, 0, 0, scale, 0, 0]])
    },
  )

  it('draws nothing until the ticker runs, then 520 dots per frame', () => {
    const { recorder } = mount({ nx: 0.1, ny: -0.2 })
    expect(recorder.dots).toHaveLength(0)

    ticker.frame(2)

    expect(recorder.clears).toEqual([[0, 0, 1000, 600]])
    expect(recorder.dots).toHaveLength(520)
    for (const expected of FRAME_DOTS) {
      expectDot({ dot: recorder.dots[expected[0]], expected })
    }
    expect(recorder.globalAlpha).toBe(1)
  })

  it('paints each dot in its ink and sets the fill only when the ink changes', () => {
    const { recorder } = mount()
    ticker.frame(1)

    const fills = recorder.dots.map((d) => d.fillStyle)
    expect(fills).toEqual(fills.map((_, i) => inkOf(i)))
    const changes = fills.filter((f, i) => i === 0 || f !== fills[i - 1])
    expect(recorder.fillWrites).toBe(changes.length)
    expect(recorder.dots.every((d) => d.arcs === 1)).toBe(true)
  })

  it('only resizes on window resize while animating, and stops on dispose', () => {
    const { canvas, recorder, harness } = mount()
    vi.stubGlobal('innerWidth', 800)
    window.dispatchEvent(new Event('resize'))

    expect(canvas.width).toBe(800)
    expect(recorder.dots).toHaveLength(0)

    harness.dispose()
    expect(ticker.fns.size).toBe(0)
    vi.stubGlobal('innerWidth', 600)
    window.dispatchEvent(new Event('resize'))
    expect(canvas.width).toBe(800)
  })

  describe('with reduced motion', () => {
    it('draws one still frame at t = 0 without the ticker', () => {
      const { recorder } = mount({ reduce: true })

      expect(ticker.fns.size).toBe(0)
      expect(recorder.dots).toHaveLength(520)
      expectDot({
        dot: recorder.dots[0],
        expected: [0, 620, 300, 1.36, MAGENTA, 0.2986875],
      })
      expectDot({
        dot: recorder.dots[1],
        expected: [1, 597.227038, 312.934461, 2.208, PURPLE, 0.684762],
      })
    })

    it('resizes and redraws the still field on resize until unmount', () => {
      const { canvas, recorder, harness } = mount({ reduce: true })
      vi.stubGlobal('innerWidth', 800)
      window.dispatchEvent(new Event('resize'))

      expect(canvas.width).toBe(800)
      expect(recorder.dots).toHaveLength(1040)
      expect(recorder.clears).toEqual([
        [0, 0, 1000, 600],
        [0, 0, 800, 600],
      ])

      harness.dispose()
      window.dispatchEvent(new Event('resize'))
      expect(recorder.dots).toHaveLength(1040)
    })
  })
})
