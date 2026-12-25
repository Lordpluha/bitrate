import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountPartners2d } from './fallback2d'
import { engineHarness, ticker } from './fallback2d.fixture'
import {
  expectPlacement,
  partnerZone,
  type placement,
  placements,
  pointerAt,
} from './fallback2d.partners.fixture'

vi.mock('gsap', async () => {
  const { ticker } = await import('./fallback2d.fixture')
  return { gsap: { ticker } }
})

/** The bubbles whose placement is checked: two small, one large and the last one. */
const WATCHED = [0, 1, 4, 21] as const
const FIRST = { x: 1250, y: 400 } as const
/** Still squash of a bubble moving at its full entry speed. */
const FULL = [1.12, 1 / 1.12] as const

/** Expected [x, y] of the watched bubbles after one frame at the normal frame rate. */
const ONE_FRAME = [
  [1201.42882, 342.876077],
  [-110.859678, 739.509743],
  [-302.949628, 213.773662],
  [1174.49463, 430.843096],
] as const

let h: ReturnType<typeof engineHarness> | undefined

const mount = ({ reduce = false }: { reduce?: boolean } = {}) => {
  h = engineHarness({ reduce })
  const { zone } = partnerZone({ root: h.root })
  const reset = mountPartners2d(h.ctx)
  const watched = () => placements({ zone, indexes: WATCHED })
  return { harness: h, zone, reset, watched }
}

const expectAll = ({
  actual,
  expected,
}: {
  actual: ReturnType<typeof placement>[]
  expected: readonly (readonly number[])[]
}) => {
  expected.forEach((e, i) => {
    expectPlacement({ actual: actual[i] ?? null, expected: e })
  })
}

afterEach(() => {
  h?.teardown()
  h = undefined
})

describe('mountPartners2d motion', () => {
  it('flies the bubbles in from the edges and squashes them by speed', () => {
    const { watched } = mount()
    expect(watched()).toEqual([null, null, null, null])

    ticker.frame()

    expectAll({
      actual: watched(),
      expected: ONE_FRAME.map(([x, y]) => [x, y, ...FULL]),
    })
  })

  it('caps a long frame at 33 ms', () => {
    const { watched } = mount()
    ticker.ratio = 10
    ticker.frame()

    expectAll({
      actual: watched(),
      expected: [
        [1195.286162, 342.327366],
        [-106.296051, 735.515746],
        [-296.780964, 213.91884],
        [1168.315478, 430.598805],
      ],
    })
  })

  it.each([0, 5])('stands still while scene %i is on screen', (index) => {
    const { harness, watched } = mount()
    harness.ctx.state.index = index
    ticker.frame()

    expect(watched()).toEqual([null, null, null, null])
  })

  it('pushes bubbles away from a nearby pointer', () => {
    const { zone, watched } = mount()
    pointerAt({ zone, type: 'pointermove', x: FIRST.x + 30, y: FIRST.y })
    ticker.frame()

    expectAll({
      actual: watched(),
      expected: [
        [1177.821036, 341.30648],
        ONE_FRAME[1],
        ONE_FRAME[2],
        [1172.12843, 434.365373],
      ],
    })
  })

  it('stays finite with the pointer exactly on a bubble centre', () => {
    const { zone, watched } = mount()
    pointerAt({ zone, type: 'pointermove', ...FIRST })
    ticker.frame()

    expectAll({
      actual: watched(),
      expected: [
        [1199.963766, 333.06148],
        ONE_FRAME[1],
        ONE_FRAME[2],
        [1175.532196, 436.323815, 1.105857, 0.904276],
      ],
    })
  })

  it('forgets the pointer when it leaves the zone', () => {
    const { zone, watched } = mount()
    pointerAt({ zone, type: 'pointermove', x: FIRST.x + 30, y: FIRST.y })
    pointerAt({ zone, type: 'pointerleave' })
    ticker.frame()

    expectAll({ actual: watched(), expected: ONE_FRAME })
  })

  it('pulls a grabbed bubble towards the pointer, even after it leaves', () => {
    const { zone, watched } = mount()
    pointerAt({ zone, type: 'pointerdown', ...FIRST })
    pointerAt({ zone, type: 'pointermove', x: 600, y: 300 })
    pointerAt({ zone, type: 'pointerleave' })
    ticker.frame()

    expectAll({
      actual: watched(),
      expected: [
        [1066.555122, 323.264149],
        ONE_FRAME[1],
        ONE_FRAME[2],
        [1174.540706, 430.295876],
      ],
    })
  })

  it('reset sends the bubbles back to their entry positions', () => {
    const { reset, watched } = mount()
    ticker.frame()
    ticker.frame()
    reset()
    ticker.frame()

    expectAll({ actual: watched(), expected: ONE_FRAME })
  })

  describe('with reduced motion', () => {
    it('settles the field at once without the ticker and returns reset', () => {
      const { reset, watched } = mount({ reduce: true })

      expect(ticker.fns.size).toBe(0)
      expect(reset).toBeTypeOf('function')
      expectAll({
        actual: watched(),
        expected: [
          [701.525397, 252.668267, 1.026499, 0.974185],
          [319.794866, 364.521185, 1.025264, 0.975358],
          [91.19738, 195.928974, 1.044251, 0.957624],
          [702.402504, 349.924063, 1.046706, 0.955378],
        ],
      })
    })
  })
})
