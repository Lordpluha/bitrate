import { describe, expect, it } from 'vitest'
import type { SceneId } from '../../model/scenes'
import { at, indices, wrapAngle } from './layouts.fixture'

/** The golden angle: each shell particle turns this far around the axis from the last. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

type Shell = {
  scene: SceneId
  from: number
  to: number
  /** Particles in the shell. */
  n: number
  r: number
  cx: number
  cy: number
  /** A dome: heights run 0…1 of the radius instead of 1…-1. */
  hemi: boolean
}

/** Height of shell particle `i` as a share of the radius, above the centre. */
const heightOf = ({ i, n, hemi }: { i: number; n: number; hemi: boolean }) =>
  hemi ? i / n : 1 - (i / (n - 1)) * 2

const expectFibShell = (shell: Shell) => {
  const { scene, from, to, r, cx, cy } = shell
  let previous: number | null = null
  for (const i of indices({ from, to })) {
    const [x, y, z] = at({ scene, i })
    expect(Math.hypot(x - cx, y - cy, z)).toBeCloseTo(r, 1)
    expect((cy - y) / r).toBeCloseTo(heightOf({ i, ...shell }), 3)
    const ring = Math.hypot(x - cx, z)
    const azimuth = ring > 1 ? Math.atan2(z, x - cx) : null
    if (azimuth !== null && previous !== null) {
      expect(Math.abs(wrapAngle(azimuth - previous - GOLDEN))).toBeLessThan(
        0.01,
      )
    }
    previous = azimuth
  }
}

type Orbit = {
  scene: SceneId
  ids: readonly number[]
  cx: number
  cy: number
  rx: number
  ry: number
  tilt: number
}

/** Where on a tilted orbit each particle sits, as an angle; fails when one is off it. */
const orbitAngles = ({ scene, ids, cx, cy, rx, ry, tilt }: Orbit) =>
  ids.map((i) => {
    const [x, y, z] = at({ scene, i })
    const c = (x - cx) / rx
    const s = (y - cy) / (ry * Math.cos(tilt))
    expect(c * c + s * s).toBeCloseTo(1, 2)
    expect(z).toBeCloseTo((y - cy) * 2 * Math.tan(tilt), 1)
    return Math.atan2(s, c)
  })

describe('hero layout', () => {
  it('puts the first 62% on a fibonacci shell around the signal, top to bottom', () => {
    expectFibShell({
      scene: 'hero',
      from: 0,
      to: 1488,
      n: 1488,
      r: 430,
      cx: 1000,
      cy: 455,
      hemi: false,
    })
    expect(at({ scene: 'hero', i: 0 })[1]).toBeCloseTo(25, 1)
    expect(at({ scene: 'hero', i: 1487 })[1]).toBeCloseTo(885, 1)
  })

  it('walks the rest along two orbits 0.37 rad per particle, tilted opposite ways', () => {
    const orbit = {
      scene: 'hero',
      cx: 1000,
      cy: 455,
      rx: 560,
      ry: 150,
    } as const
    const first = orbitAngles({
      ...orbit,
      ids: indices({ from: 1488, to: 1944 }),
      tilt: 0.9,
    })
    const second = orbitAngles({
      ...orbit,
      ids: indices({ from: 1944, to: 2400 }),
      tilt: -0.6,
    })
    for (const angles of [first, second]) {
      angles.slice(1).forEach((angle, k) => {
        const step = angle - (angles[k] ?? Number.NaN)
        expect(Math.abs(wrapAngle(step - 0.37))).toBeLessThan(0.01)
      })
    }
  })
})

describe('partners layout', () => {
  it('wraps every particle in one loose shell around the partner spheres', () => {
    expectFibShell({
      scene: 'partners',
      from: 0,
      to: 2400,
      n: 2400,
      r: 470,
      cx: 970,
      cy: 460,
      hemi: false,
    })
  })
})

describe('cta layout', () => {
  it('raises a dome from the footer with the first 70% of particles', () => {
    expectFibShell({
      scene: 'cta',
      from: 0,
      to: 1680,
      n: 1680,
      r: 560,
      cx: 720,
      cy: 900,
      hemi: true,
    })
    for (const i of indices({ from: 0, to: 1680 })) {
      expect(at({ scene: 'cta', i })[1]).toBeLessThanOrEqual(900.01)
    }
  })

  it('spreads the rest around a whole tilted halo', () => {
    const angles = orbitAngles({
      scene: 'cta',
      ids: indices({ from: 1680 }),
      cx: 720,
      cy: 800,
      rx: 700,
      ry: 90,
      tilt: 1.2,
    })
    const quadrants = new Set(
      angles.map((a) => Math.floor((a + Math.PI) / (Math.PI / 2))),
    )
    expect(quadrants.size).toBe(4)
  })
})
