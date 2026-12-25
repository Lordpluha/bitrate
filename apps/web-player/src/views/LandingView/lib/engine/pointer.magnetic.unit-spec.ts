import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountPointer } from './pointer'
import {
  type PointerHarness,
  pointerAt,
  pointerHarness,
  quickTos,
  sent,
  setBox,
} from './pointer.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./pointer.fixture')
  return { gsap: fakeGsap }
})

let h: PointerHarness

afterEach(() => {
  h.teardown()
})

/** Mounts one magnetic 40×20 button at (100, 50), centred on (120, 60). */
const mountButton = () => {
  h = pointerHarness({ markup: '<button class="magnetic"></button>' })
  const button = h.find('.magnetic')
  setBox({ el: button, left: 100, top: 50, width: 40, height: 20 })
  mountPointer(h.ctx)
  return button
}

const offset = (button: Element) => ({
  x: sent({ el: button, prop: 'x' }),
  y: sent({ el: button, prop: 'y' }),
})

describe('mountPointer: magnetic buttons', () => {
  it('leans towards the pointer: 30% across, 40% down from its centre', () => {
    const button = mountButton()
    pointerAt({ target: button, x: 200, y: 100 })
    const { x, y } = offset(button)
    expect(x).toHaveLength(1)
    expect(x[0]).toBeCloseTo(24)
    expect(y[0]).toBeCloseTo(16)
  })

  it('leans the other way when the pointer is above-left of the centre', () => {
    const button = mountButton()
    pointerAt({ target: button, x: 110, y: 55 })
    const { x, y } = offset(button)
    expect(x[0]).toBeCloseTo(-3)
    expect(y[0]).toBeCloseTo(-2)
  })

  it('springs back to rest when the pointer leaves', () => {
    const button = mountButton()
    pointerAt({ target: button, x: 200, y: 100 })
    pointerAt({ target: button, type: 'pointerleave' })
    const { x, y } = offset(button)
    expect(x.at(-1)).toBe(0)
    expect(y.at(-1)).toBe(0)
  })

  it('moves with an elastic half-second ease', () => {
    const button = mountButton()
    const vars = { duration: 0.5, ease: 'elastic.out(1, .4)' }
    expect(quickTos.get(button)?.x?.vars).toEqual(vars)
    expect(quickTos.get(button)?.y?.vars).toEqual(vars)
  })

  it('stops reacting after unmount', () => {
    const button = mountButton()
    h.abort()
    pointerAt({ target: button, x: 200, y: 100 })
    pointerAt({ target: button, type: 'pointerleave' })
    expect(offset(button)).toEqual({ x: [], y: [] })
  })

  it('ignores elements without the magnetic class', () => {
    h = pointerHarness({ markup: '<button class="other"></button>' })
    mountPointer(h.ctx)
    expect(quickTos.has(h.find('.other'))).toBe(false)
  })
})
