import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { playIntro } from './intro'
import {
  A_REST,
  addLogo,
  B_HEAD_PATH,
  CONNECT_PATH,
  installSvgGeometry,
  introContext,
  nums,
  observers,
} from './intro.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./intro.fixture')
  return { gsap: fakeGsap }
})

let undo: () => void

beforeEach(() => {
  undo = installSvgGeometry()
  addLogo()
})

afterEach(() => {
  undo()
})

const draw = (size: { width: number; height: number }) => {
  const { ctx, el } = introContext(size)
  void playIntro(ctx)
  const svg = el.querySelector('svg')
  if (!svg) throw new Error('no svg drawn')
  const [lead, out, route] = svg.querySelectorAll(':scope > path')
  return { svg, el, lead, out, route }
}

const expectNums = ({
  actual,
  expected,
}: {
  actual: string | null | undefined
  expected: number[]
}) => {
  const got = nums({ text: actual })
  expect(got).toHaveLength(expected.length)
  expected.forEach((n, i) => {
    expect(got[i]).toBeCloseTo(n, 3)
  })
}

const endpoints = (el: Element | null) =>
  ['x1', 'y1', 'x2', 'y2'].map((k) => Number(el?.getAttribute(k)))

/** A 2000×1000 canvas: the mark is 30% of 1000 px tall, centred. */
const WIDE = { vx: -1814.8333, vy: -787.1667, vw: 5166.6667, vh: 2583.3333 }

describe('drawLogo layout', () => {
  it('centres the mark at 30% of the short side of a wide canvas', () => {
    const { svg } = draw({ width: 2000, height: 1000 })
    expectNums({
      actual: svg.getAttribute('viewBox'),
      expected: [WIDE.vx, WIDE.vy, WIDE.vw, WIDE.vh],
    })
  })

  it('uses the width as the short side of a tall canvas', () => {
    const { svg } = draw({ width: 1000, height: 2000 })
    expectNums({
      actual: svg.getAttribute('viewBox'),
      expected: [-523.1667, -2078.8333, 2583.3333, 5166.6667],
    })
  })

  it('treats an unmeasured canvas as one pixel square', () => {
    const { svg } = draw({ width: 0, height: 0 })
    expectNums({
      actual: svg.getAttribute('viewBox'),
      expected: [-523.1667, -787.1667, 2583.3333, 2583.3333],
    })
  })

  it('flies the lead ribbon in from beyond the top-left corner to bar A', () => {
    const { lead } = draw({ width: 2000, height: 1000 })
    expectNums({
      actual: lead?.getAttribute('d'),
      expected: [-2050.8333, -1023.1667, -988.1667, -735.5, 430, 211, 560, 211],
    })
  })

  it('sends the out ribbon past the bottom-left corner', () => {
    const { out } = draw({ width: 2000, height: 1000 })
    expectNums({
      actual: out?.getAttribute('d'),
      expected: [640, 805, 520, 805, -1298.1667, 1589.5, -2145.2333, 2032.1667],
    })
  })

  it('aims both ribbon gradients along their ribbons', () => {
    const { svg } = draw({ width: 2000, height: 1000 })
    const gi = endpoints(svg.querySelector('#gi-intro'))
    const go = endpoints(svg.querySelector('#go-intro'))
    ;[-2050.8333, -1023.1667, 560, 211].forEach((n, i) => {
      expect(gi[i]).toBeCloseTo(n, 3)
    })
    ;[640, 805, -2145.2333, 2032.1667].forEach((n, i) => {
      expect(go[i]).toBeCloseTo(n, 3)
    })
  })

  it('routes the pen through the lead, both bars and the out ribbon', () => {
    const { lead, out, route } = draw({ width: 2000, height: 1000 })
    const outPath = (out?.getAttribute('d') ?? '').replace('M 640 805 ', '')
    expect(route?.getAttribute('d')).toBe(
      `${lead?.getAttribute('d')} ${A_REST} ${CONNECT_PATH} L 860 493 ${B_HEAD_PATH} ${outPath}`,
    )
  })

  it('lays the drawing out again when the canvas resizes', () => {
    const { svg, el, lead } = draw({ width: 2000, height: 1000 })
    expect(observers).toHaveLength(1)
    expect(observers[0]?.observed).toEqual([el])
    Object.defineProperty(el, 'clientWidth', { value: 1000 })
    Object.defineProperty(el, 'clientHeight', { value: 2000 })
    observers[0]?.callback()
    expectNums({
      actual: svg.getAttribute('viewBox'),
      expected: [-523.1667, -2078.8333, 2583.3333, 5166.6667],
    })
    expect(nums({ text: lead?.getAttribute('d') })[0]).toBeCloseTo(-759.1667, 3)
  })
})
