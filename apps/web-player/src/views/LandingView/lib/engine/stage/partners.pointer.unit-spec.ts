import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Built, buildPartners, cleanupPartners } from './partners.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))
vi.mock('../physics')

afterEach(cleanupPartners)

const pointerOf = ({ pz }: { pz: Built['pz'] }) => {
  if (!pz.pointer) throw new Error('no pointer')
  return [pz.pointer.x, pz.pointer.y, pz.pointer.z]
}

const expectNear = ({ got, want }: { got: number[]; want: number[] }) => {
  want.forEach((w, i) => {
    expect(got[i]).toBeCloseTo(w, 9)
  })
}

/** A group drawn at (1, -2) with the given scale. */
const placed = ({ appear }: { appear: number }) => {
  const b = buildPartners({
    board: { k: 2, ox: 0, oy: 0, s: 1 },
    toWorld: (sx, sy) => [sx + 1, sy - 2],
  })
  b.api.show(true)
  b.pz.appear = appear
  b.api.frame(0)
  return b
}

describe('createPartners: pointer position', () => {
  it('casts the pointer onto the spheres plane', () => {
    const b = buildPartners()
    b.fire({ type: 'pointermove', at: { x: 5, y: 2.5 } })
    expectNear({ got: pointerOf(b), want: [5, 2.5, 0] })
    b.fire({ type: 'pointermove', at: { x: -7, y: -3 } })
    expectNear({ got: pointerOf(b), want: [-7, -3, 0] })
  })

  it('maps it into the group space of a moved and scaled group', () => {
    const b = placed({ appear: 1 })
    expect(b.group.scale.x).toBe(2)
    b.fire({ type: 'pointermove', at: { x: 5, y: 2.5 } })
    expectNear({ got: pointerOf(b), want: [2, 2.25, 0] })
  })

  it('treats a group shrunk to nothing as unscaled', () => {
    const b = placed({ appear: 0 })
    b.fire({ type: 'pointermove', at: { x: 5, y: 2.5 } })
    expectNear({ got: pointerOf(b), want: [4, 4.5, 0] })
  })

  it('has no pointer when the ray misses the plane', () => {
    const errors: unknown[] = []
    const onError = (e: ErrorEvent) => errors.push(e.error)
    window.addEventListener('error', onError)
    const b = buildPartners({ facing: false })
    b.fire({ type: 'pointermove', at: { x: 5, y: 2.5 } })
    expect(b.pz.pointer).toBeNull()
    b.fire({ type: 'pointerdown', at: { x: 5, y: 2.5 } })
    window.removeEventListener('error', onError)
    expect(errors).toEqual([])
    expect(b.pz.grab).toBeNull()
    expect(b.capture).not.toHaveBeenCalled()
    expect(b.state.dragging).toBe(false)
  })

  it('forgets a free pointer that leaves the zone but keeps a held one', () => {
    const b = buildPartners()
    b.fire({ type: 'pointermove', at: { x: 0, y: 0 } })
    b.fire({ type: 'pointerleave' })
    expect(b.pz.pointer).toBeNull()
    const ball = b.balls[17]
    if (!ball) throw new Error('no ball')
    b.fire({ type: 'pointerdown', at: { x: 6.5, y: -0.1 } })
    expect(b.pz.grab?.m).toBe(ball)
    b.fire({ type: 'pointerleave' })
    expect(b.pz.pointer).not.toBeNull()
  })
})

describe('createPartners: grabbing', () => {
  /** World centre of a sphere as scattered (before any frame moves it). */
  const centre = ({ b, i }: { b: Built; i: number }) => {
    b.api.show(true)
    b.api.frame(0)
    const p = b.balls[i]?.position
    if (!p) throw new Error('no ball')
    return { x: p.x, y: p.y }
  }

  it('grabs the sphere under the pointer and captures the pointer', () => {
    const b = buildPartners()
    const at = centre({ b, i: 2 })
    b.fire({ type: 'pointerdown', at, pointerId: 9 })
    expect(b.pz.grab?.m).toBe(b.balls[2])
    expect(b.capture).toHaveBeenCalledWith(9)
    expect(b.state.dragging).toBe(true)
    expectNear({ got: pointerOf(b), want: [at.x, at.y, 0] })
  })

  it('picks the nearest of overlapping spheres, whichever comes first', () => {
    const b = buildPartners()
    b.fire({ type: 'pointerdown', at: centre({ b, i: 7 }) })
    expect(b.pz.grab?.m).toBe(b.balls[7])
  })

  it('reaches a little past the rim (15%)', () => {
    const b = buildPartners()
    const c = centre({ b, i: 17 })
    const r = b.balls[17]?.scale.x ?? 0
    const r0 = r / (1 + 0.006 * 4)
    b.fire({ type: 'pointerdown', at: { x: c.x + r0 * 1.1, y: c.y } })
    expect(b.pz.grab?.m).toBe(b.balls[17])
  })

  it('grabs nothing on empty space but still tracks the pointer', () => {
    const b = buildPartners()
    b.fire({ type: 'pointerdown', at: { x: 0, y: 0 } })
    expect(b.pz.grab).toBeNull()
    expect(b.capture).not.toHaveBeenCalled()
    expect(b.state.dragging).toBe(false)
    expectNear({ got: pointerOf(b), want: [0, 0, 0] })
  })

  it.each(['pointerup', 'pointercancel'])('lets go on %s', (type) => {
    const b = buildPartners()
    b.fire({ type: 'pointerdown', at: centre({ b, i: 2 }) })
    b.fire({ type })
    expect(b.pz.grab).toBeNull()
    expect(b.state.dragging).toBe(false)
  })

  it('stops listening once the landing unmounts', () => {
    const b = buildPartners()
    const at = centre({ b, i: 2 })
    b.fire({ type: 'pointerdown', at })
    b.controller.abort()
    b.fire({ type: 'pointerup' })
    b.fire({ type: 'pointercancel' })
    b.fire({ type: 'pointerleave' })
    expect(b.pz.grab?.m).toBe(b.balls[2])
    expect(b.state.dragging).toBe(true)
    b.fire({ type: 'pointermove', at: { x: 0, y: 0 } })
    expectNear({ got: pointerOf(b), want: [at.x, at.y, 0] })
    const fresh = buildPartners()
    fresh.controller.abort()
    fresh.fire({ type: 'pointerdown', at: centre({ b: fresh, i: 2 }) })
    expect(fresh.pz.grab).toBeNull()
  })
})
