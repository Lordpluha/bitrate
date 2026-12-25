import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountPointer } from './pointer'
import {
  type PointerHarness,
  pointerAt,
  pointerHarness,
  quickTos,
  sent,
  setBox,
  tos,
} from './pointer.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./pointer.fixture')
  return { gsap: fakeGsap }
})

let h: PointerHarness

afterEach(() => {
  h.teardown()
})

/** Mounts one tiltable 200×100 card at (100, 50). */
const mountCard = () => {
  h = pointerHarness({ markup: '<div class="tiltable"></div>' })
  const card = h.find('.tiltable')
  setBox({ el: card, left: 100, top: 50, width: 200, height: 100 })
  mountPointer(h.ctx)
  return card
}

const tilt = (card: Element) => ({
  y: sent({ el: card, prop: 'rotateY' }),
  x: sent({ el: card, prop: 'rotateX' }),
  perspective: sent({ el: card, prop: 'transformPerspective' }),
})

const settles = (card: Element) => tos.filter((t) => t.target === card)

describe('mountPointer: tiltable cards', () => {
  it('turns towards the pointer, up to 5° each way', () => {
    const card = mountCard()
    pointerAt({ target: card, x: 250, y: 125 })
    const { x, y, perspective } = tilt(card)
    expect(y).toHaveLength(1)
    expect(y[0]).toBeCloseTo(2.5)
    expect(x[0]).toBeCloseTo(-2.5)
    expect(perspective).toEqual([1000])
  })

  it('turns the other way from the top-left quarter', () => {
    const card = mountCard()
    pointerAt({ target: card, x: 125, y: 60 })
    const { x, y } = tilt(card)
    expect(y[0]).toBeCloseTo(-3.75)
    expect(x[0]).toBeCloseTo(4)
  })

  it('retargets every axis over 0.4s', () => {
    const card = mountCard()
    const props = quickTos.get(card)
    for (const prop of ['rotateY', 'rotateX', 'transformPerspective']) {
      expect(props?.[prop]?.vars).toEqual({ duration: 0.4 })
    }
  })

  it('settles flat when the pointer leaves', () => {
    const card = mountCard()
    pointerAt({ target: card, type: 'pointerleave' })
    expect(settles(card).map((t) => t.vars)).toEqual([
      { rotateX: 0, rotateY: 0, duration: 0.6 },
    ])
  })

  it('cancels the settle when the pointer comes back', () => {
    const card = mountCard()
    pointerAt({ target: card, type: 'pointerleave' })
    pointerAt({ target: card, x: 250, y: 125 })
    expect(settles(card)[0]?.kill).toHaveBeenCalledTimes(1)
    pointerAt({ target: card, x: 250, y: 125 })
    expect(settles(card)[0]?.kill).toHaveBeenCalledTimes(1)
    expect(tilt(card).y).toHaveLength(2)
  })

  it('stops reacting after unmount', () => {
    const card = mountCard()
    h.abort()
    pointerAt({ target: card, x: 250, y: 125 })
    pointerAt({ target: card, type: 'pointerleave' })
    expect(tilt(card).y).toEqual([])
    expect(settles(card)).toHaveLength(0)
  })
})
