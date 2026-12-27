import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { playIntro } from './intro'
import {
  addLogo,
  findCall,
  installSvgGeometry,
  introContext,
  LEN,
} from './intro.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./intro.fixture')
  return { gsap: fakeGsap }
})

/**
 * Fake lengths (see LEN): lead 100, bar A rest 450, connector 50, bar B head 300, out 200,
 * route 1000; so bar B starts at 600 and the out ribbon at 900.
 */
type Pen = { pen: number; tail: number }

let undo: () => void
let svg: SVGSVGElement

beforeEach(() => {
  undo = installSvgGeometry()
  addLogo()
  const { ctx, el } = introContext()
  void playIntro(ctx)
  const drawn = el.querySelector('svg')
  if (!drawn) throw new Error('no svg drawn')
  svg = drawn
})

afterEach(() => {
  undo()
})

/** Moves the pen and the ribbon's tail, then repaints as the timeline would. */
const paintAt = ({ pen, tail }: Pen) => {
  const call = findCall({ method: 'tl.to', key: 'pen' })
  Object.assign(call.target as Pen, { pen, tail })
  ;(call.vars.onUpdate as () => void)()
}

const offset = (el: Element | undefined) =>
  Number((el as SVGElement | undefined)?.style.strokeDashoffset)

/** [lead, out, bar A spine, bar B spine] dash offsets. */
const offsets = () => {
  const paths = svg.querySelectorAll(':scope > path')
  const spines = svg.querySelectorAll('mask path')
  return [paths[0], paths[1], spines[0], spines[1]].map(offset)
}

const headAt = () => {
  const head = svg.querySelector('circle')
  return [Number(head?.getAttribute('cx')), Number(head?.getAttribute('cy'))]
}

describe('drawLogo paint', () => {
  it('starts with every ribbon and bar hidden and the head at the start', () => {
    expect(offsets()).toEqual([LEN.lead, LEN.out, LEN.spineA, LEN.spineB])
    expect(headAt()).toEqual([0, 0])
  })

  it('resets the pen when the timeline starts', () => {
    paintAt({ pen: 500, tail: 0 })
    const reset = findCall({ method: 'tl.set', key: 'pen' })
    Object.assign(reset.target as Pen, reset.vars)
    ;(reset.vars.onComplete as () => void)()
    expect(offsets()).toEqual([LEN.lead, LEN.out, LEN.spineA, LEN.spineB])
    expect(reset.position).toBe(0)
  })

  it('draws the lead ribbon halfway before bar A appears', () => {
    paintAt({ pen: 50, tail: 0 })
    expect(offsets()).toEqual([50, 200, 600, 400])
    expect(headAt()).toEqual([50, 25])
  })

  it('shows the tip of bar A as the ribbon arrives', () => {
    paintAt({ pen: 100, tail: 0 })
    expect(offsets()).toEqual([0, 200, 480, 400])
  })

  it('paints bar A along its rest of the route', () => {
    paintAt({ pen: 325, tail: 0 })
    expect(offsets()).toEqual([0, 200, 240, 400])
  })

  it('keeps bar B hidden until the pen reaches it', () => {
    paintAt({ pen: 599, tail: 0 })
    expect(offsets()[3]).toBe(400)
  })

  it('paints the head of bar B, then completes it once the out ribbon starts', () => {
    paintAt({ pen: 750, tail: 0 })
    expect(offsets()).toEqual([0, 200, 0, 250])
    paintAt({ pen: 899, tail: 0 })
    expect(offsets()[3]).toBeCloseTo(101, 5)
    paintAt({ pen: 900, tail: 0 })
    expect(offsets()).toEqual([0, 200, 0, 0])
  })

  it('draws the out ribbon and pulls the tail through both ribbons', () => {
    paintAt({ pen: 1000, tail: 950 })
    expect(offsets()).toEqual([-100, 50, 0, 0])
    paintAt({ pen: 1100, tail: 1100 })
    expect(offsets()).toEqual([-100, -200, 0, 0])
  })

  it('pulls the lead ribbon off with a partial tail', () => {
    paintAt({ pen: 300, tail: 25 })
    expect(offsets()[0]).toBe(-25)
  })

  it('keeps the head on the route when the pen overshoots either end', () => {
    paintAt({ pen: 1200, tail: 0 })
    expect(headAt()).toEqual([LEN.total, LEN.total / 2])
    paintAt({ pen: -5, tail: 0 })
    expect(headAt()).toEqual([0, 0])
    expect(offsets()).toEqual([LEN.lead, LEN.out, LEN.spineA, LEN.spineB])
  })

  it('aims the pen at the whole route length and repaints on every frame', () => {
    const write = findCall({ method: 'tl.to', key: 'pen' })
    expect((write.vars.pen as () => number)()).toBe(LEN.total)
    expect(write.vars).toMatchObject({ duration: 2.4, ease: 'power1.inOut' })
    expect(write.position).toBe(0)
    const tail = findCall({ method: 'tl.to', key: 'tail' })
    expect((tail.vars.tail as () => number)()).toBe(LEN.total)
    expect(tail.vars).toMatchObject({ duration: 1.3, ease: 'power2.in' })
    expect(tail.position).toBe(1.6)
    Object.assign(tail.target as Pen, { pen: 1100, tail: 1100 })
    ;(tail.vars.onUpdate as () => void)()
    expect(offsets()[1]).toBe(-200)
  })
})
