import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOBILE_LOOK } from './looks'
import { buildSignal, look, setViewport } from './signal.fixture'
import { busy, resetGsap, tweensOf } from './signal.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./signal.gsap.fixture')
  return { gsap: fakeGsap }
})

const initial = { w: window.innerWidth, h: window.innerHeight }

beforeEach(() => setViewport({ w: 1440, h: 900 }))
afterEach(() => {
  resetGsap()
  setViewport(initial)
})

/** The single tween sent to a target. */
const only = ({ target }: { target: object }) => {
  const list = tweensOf({ target })
  expect(list).toHaveLength(1)
  const [vars] = list
  if (!vars) throw new Error('no tween')
  return vars
}

/* board { k: 0.5, ox: 100, oy: 50, s: 2 }; look x 300, y 100, size 200 */
describe('createSignal.place on desktop', () => {
  it('moves the group to the look’s spot on the board, in world units', () => {
    const { api, group } = buildSignal()
    api.place(look(), 2)
    const pos = only({ target: group.position })
    /* sx = 100 + 300 * 2 = 700, sy = 50 + 100 * 2 = 250 */
    expect(pos.x).toBeCloseTo((700 - 720) * 0.5)
    expect(pos.y).toBeCloseTo(-(250 - 450) * 0.5)
    expect(pos.duration).toBe(2)
    expect(pos.ease).toBe('expo.inOut')
  })

  it('grows to the look’s size over the whole move', () => {
    const { api, group } = buildSignal()
    api.place(look(), 2)
    const scale = only({ target: group.scale })
    /* size = 200 * 2 = 400, sc = 400 / 2 * 0.5 = 100 */
    expect(scale).toMatchObject({ x: 100, y: 100, z: 100, duration: 2 })
    expect(scale.ease).toBe('power3.in')
  })

  it('does not count a shape already at its size as shrinking', () => {
    const { api, group } = buildSignal()
    group.scale.setScalar(100)
    api.place(look(), 2)
    expect(only({ target: group.scale }).duration).toBe(2)
  })

  it('shrinks quickly before travelling when the next look is smaller', () => {
    const { api, group } = buildSignal()
    group.scale.setScalar(150)
    api.place(look(), 2)
    const scale = only({ target: group.scale })
    expect(scale.x).toBe(100)
    expect(scale.duration).toBeCloseTo(2 * 0.55)
    expect(scale.ease).toBe('power3.out')
  })

  it('tilts to the look’s rotation', () => {
    const { api, group } = buildSignal()
    api.place(look({ rx: 0.3, rz: 0.1 }), 2)
    expect(only({ target: group.rotation })).toMatchObject({
      x: 0.3,
      z: 0.1,
      duration: 2,
      ease: 'power3.inOut',
    })
  })

  it('levels the roll when a look has none', () => {
    const { api, group } = buildSignal()
    api.place(look({ rz: undefined }), 2)
    expect(only({ target: group.rotation }).z).toBe(0)
  })

  it('keeps its speed when it interrupts a move still running', () => {
    const { api, group } = buildSignal()
    busy.add(group.position)
    api.place(look(), 2)
    expect(only({ target: group.position }).ease).toBe('power3.out')
    expect(only({ target: group.rotation }).ease).toBe('power3.out')
  })
})

describe('createSignal.place on a phone', () => {
  it('steps out to a corner of the screen and shrinks away', () => {
    setViewport({ w: 400, h: 800 })
    const { api, group } = buildSignal()
    api.place(look(), 2)
    const pos = only({ target: group.position })
    const sx = 400 * MOBILE_LOOK.x
    const sy = 800 * MOBILE_LOOK.y
    expect(pos.x).toBeCloseTo((sx - 200) * 0.5)
    expect(pos.y).toBeCloseTo(-(sy - 400) * 0.5)
    const scale = only({ target: group.scale })
    expect(scale).toMatchObject({ x: 0, y: 0, z: 0 })
    expect(scale.duration).toBeCloseTo(2 * 0.55)
  })
})
