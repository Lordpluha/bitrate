import { describe, expect, it } from 'vitest'
import { collideBalls, type PhysicsBall } from './physics'

type Vec = PhysicsBall['p']

const vec = (x: number, y: number, z: number): Vec => ({ x, y, z })

const make = (r: number, p: Vec, v: Vec = vec(0, 0, 0)): PhysicsBall => ({
  r,
  p,
  v,
})

const expectVec = (actual: Vec, expected: Vec) => {
  expect(actual.x).toBeCloseTo(expected.x, 9)
  expect(actual.y).toBeCloseTo(expected.y, 9)
  expect(actual.z).toBeCloseTo(expected.z, 9)
}

/** Centres 7 apart along the unit normal (2, 3, 6) / 7, radii 5 + 5: overlap of 3. */
const normal = vec(2 / 7, 3 / 7, 6 / 7)
const along = (base: Vec, k: number): Vec =>
  vec(base.x + normal.x * k, base.y + normal.y * k, base.z + normal.z * k)

describe('collideBalls in 3D with unequal masses', () => {
  const setup = () => {
    const aStart = vec(1, -2, 3)
    const a = make(5, { ...aStart }, vec(1, 1, 1))
    const b = make(5, along(aStart, 7), vec(0, 0, 0))
    const inverseMass = (o: PhysicsBall) => (o === a ? 0.5 : 2)
    collideBalls({ balls: [a, b], dims: 3, bounce: 1.5, inverseMass })
    return { a, b, aStart }
  }

  it('splits the overlap by inverse mass along the normal', () => {
    const { a, b, aStart } = setup()
    // ma / sum = 0.2 and mb / sum = 0.8 of the 3-unit overlap.
    expectVec(a.p, along(aStart, -0.6))
    expectVec(b.p, along(aStart, 7 + 2.4))
  })

  it('applies the bounce impulse on every axis, scaled by inverse mass', () => {
    const { a, b } = setup()
    // Closing speed 11/7, impulse (11/7 * 1.5) / 2.5 = 33/35.
    const imp = 33 / 35
    expectVec(
      a.v,
      vec(
        1 - normal.x * imp * 0.5,
        1 - normal.y * imp * 0.5,
        1 - normal.z * imp * 0.5,
      ),
    )
    expectVec(
      b.v,
      vec(normal.x * imp * 2, normal.y * imp * 2, normal.z * imp * 2),
    )
  })

  it('leaves the normal relative speed at -restitution × the closing speed', () => {
    const { a, b } = setup()
    const rv =
      (b.v.x - a.v.x) * normal.x +
      (b.v.y - a.v.y) * normal.y +
      (b.v.z - a.v.z) * normal.z
    expect(rv).toBeCloseTo((11 / 7) * 0.5, 9)
  })
})

describe('collideBalls dimensions', () => {
  it('ignores depth in 2D: balls far apart in z still collide in the plane', () => {
    const a = make(10, vec(0, 0, 0), vec(5, 0, 3))
    const b = make(10, vec(15, 0, 100), vec(-5, 0, -3))
    collideBalls({ balls: [a, b], dims: 2, bounce: 1.5 })
    expect(b.p.x - a.p.x).toBeCloseTo(20, 9)
    expect([a.p.z, b.p.z, a.v.z, b.v.z]).toEqual([0, 100, 3, -3])
  })

  it('uses depth in 3D: balls overlapping in the plane but far apart in z do not touch', () => {
    const a = make(10, vec(0, 0, 0), vec(5, 0, 0))
    const b = make(10, vec(15, 0, 100), vec(-5, 0, 0))
    collideBalls({ balls: [a, b], dims: 3, bounce: 1.5 })
    expect([a.p.x, b.p.x, a.v.x, b.v.x]).toEqual([0, 15, 5, -5])
  })

  it('pushes balls apart along z in 3D', () => {
    const a = make(10, vec(0, 0, 0), vec(0, 0, 2))
    const b = make(10, vec(0, 0, 16), vec(0, 0, -2))
    collideBalls({ balls: [a, b], dims: 3, bounce: 2 })
    expect(a.p.z).toBeCloseTo(-2, 9)
    expect(b.p.z).toBeCloseTo(18, 9)
    expect(a.v.z).toBeCloseTo(-2, 9)
    expect(b.v.z).toBeCloseTo(2, 9)
  })
})

describe('collideBalls contact rules', () => {
  it('leaves balls that exactly touch alone, even when approaching', () => {
    const a = make(10, vec(0, 0, 0), vec(5, 0, 0))
    const b = make(10, vec(20, 0, 0), vec(-5, 0, 0))
    collideBalls({ balls: [a, b], dims: 2, bounce: 1.5 })
    expect([a.p.x, b.p.x, a.v.x, b.v.x]).toEqual([0, 20, 5, -5])
  })

  it('separates overlapping balls that already move apart without a bounce', () => {
    const a = make(10, vec(0, 0, 0), vec(-1, 0, 0))
    const b = make(10, vec(15, 0, 0), vec(1, 0, 0))
    collideBalls({ balls: [a, b], dims: 2, bounce: 1.5 })
    expect(b.p.x - a.p.x).toBeCloseTo(20, 9)
    expect([a.v.x, b.v.x]).toEqual([-1, 1])
  })

  it('resolves each pair once per pass, in index order', () => {
    const a = make(10, vec(0, 0, 0))
    const left = make(10, vec(-21, 0, 0))
    const right = make(10, vec(10, 0, 0))
    collideBalls({ balls: [a, left, right], dims: 2, bounce: 1.5 })
    // The a–right push moves a into left, which this pass does not revisit.
    expect([a.p.x, left.p.x, right.p.x]).toEqual([-5, -21, 15])
  })
})

describe('collideBalls with holes in the list', () => {
  const sparse = (...entries: [number, PhysicsBall][]) => {
    const balls: PhysicsBall[] = []
    for (const [index, entry] of entries) balls[index] = entry
    return balls
  }

  it('skips an empty slot before its neighbours', () => {
    const a = make(10, vec(0, 0, 0))
    const b = make(10, vec(15, 0, 0))
    collideBalls({ balls: sparse([1, a], [2, b]), dims: 2, bounce: 1.5 })
    expect(b.p.x - a.p.x).toBeCloseTo(20, 9)
  })

  it('skips an empty slot between balls', () => {
    const a = make(10, vec(0, 0, 0))
    const b = make(10, vec(15, 0, 0))
    collideBalls({ balls: sparse([0, a], [2, b]), dims: 2, bounce: 1.5 })
    expect(b.p.x - a.p.x).toBeCloseTo(20, 9)
  })
})
