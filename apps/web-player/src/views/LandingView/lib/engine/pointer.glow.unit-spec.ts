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

const GLOW = '<div class="cursor-glow"></div>'
const MAGNETIC = '<button class="magnetic"></button>'

describe('mountPointer: cursor glow', () => {
  it('follows the pointer anywhere on the window', () => {
    h = pointerHarness({ markup: GLOW })
    mountPointer(h.ctx)
    const glow = h.find('.cursor-glow')
    pointerAt({ target: window, x: 310, y: 220 })
    expect(sent({ el: glow, prop: 'x' })).toEqual([310])
    expect(sent({ el: glow, prop: 'y' })).toEqual([220])
  })

  it('eases towards the pointer over 0.6s', () => {
    h = pointerHarness({ markup: GLOW })
    mountPointer(h.ctx)
    const glow = quickTos.get(h.find('.cursor-glow'))
    expect(glow?.x?.vars).toEqual({ duration: 0.6, ease: 'power3' })
    expect(glow?.y?.vars).toEqual({ duration: 0.6, ease: 'power3' })
  })

  it('still follows the pointer when motion is reduced', () => {
    h = pointerHarness({ markup: GLOW, reduce: true })
    mountPointer(h.ctx)
    pointerAt({ target: window, x: 5, y: 6 })
    expect(sent({ el: h.find('.cursor-glow'), prop: 'x' })).toEqual([5])
  })

  it('animates nothing when the page has no glow', () => {
    h = pointerHarness({ reduce: true })
    mountPointer(h.ctx)
    pointerAt({ target: window, x: 5, y: 6 })
    expect(quickTos.size).toBe(0)
  })
})

describe('mountPointer: hover effects gate', () => {
  const magneticFollows = () => {
    const button = h.find('.magnetic')
    setBox({ el: button, left: 0, top: 0, width: 40, height: 20 })
    pointerAt({ target: button, x: 40, y: 20 })
    return sent({ el: button, prop: 'x' }).length > 0
  }

  it('wires magnetic buttons on a hover screen without reduced motion', () => {
    h = pointerHarness({ markup: MAGNETIC })
    mountPointer(h.ctx)
    expect(magneticFollows()).toBe(true)
  })

  it('skips magnetic buttons when motion is reduced', () => {
    h = pointerHarness({ markup: MAGNETIC, reduce: true })
    mountPointer(h.ctx)
    expect(quickTos.has(h.find('.magnetic'))).toBe(false)
    expect(magneticFollows()).toBe(false)
  })

  it('skips magnetic buttons on a screen without hover', () => {
    h = pointerHarness({ markup: MAGNETIC, hover: false })
    mountPointer(h.ctx)
    expect(quickTos.has(h.find('.magnetic'))).toBe(false)
    expect(magneticFollows()).toBe(false)
  })
})
