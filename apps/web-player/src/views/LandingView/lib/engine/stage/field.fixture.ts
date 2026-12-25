import * as THREE from 'three'
import { FIELD_COUNT } from '../layouts'
import type { PaletteToken } from '../palette'
import { createField } from './field'
import type { BoardFit, StageKit } from './types'

/** Distinct colours per palette token, so a test can tell which one a uniform got. */
export const TOKEN_COLORS: Partial<Record<PaletteToken, string>> = {
  'purple-400': '#112233',
  'purple-500': '#445566',
  'magenta-500': '#778899',
}

/** A field layout where every coordinate is distinct from its neighbours'. */
export const makeLayout = ({ base }: { base: number }) => {
  const a = new Float32Array(FIELD_COUNT * 3)
  for (let n = 0; n < a.length; n++) a[n] = base + (n % 13) * 3 + (n % 5)
  return a
}

const board: BoardFit = { k: 1, ox: 0, oy: 0, s: 1 }

/** Builds a field on a real Three.js scene and exposes what the renderer would read. */
export const buildField = ({
  first = makeLayout({ base: 1 }),
  pixelRatio = 2,
}: {
  first?: Float32Array
  pixelRatio?: number
} = {}) => {
  const scene = new THREE.Scene()
  const time = { value: 0 }
  const kit: StageKit = {
    THREE,
    scene,
    color: (name) => new THREE.Color(TOKEN_COLORS[name] ?? '#000000'),
    board,
    toWorld: (sx, sy) => [sx, sy],
  }
  const api = createField({ kit, first, pixelRatio, time })
  const points = scene.children.find(
    (child): child is THREE.Points => child instanceof THREE.Points,
  )
  if (!points) throw new Error('the field was not added to the scene')
  const geometry = points.geometry
  const material = points.material
  if (!(material instanceof THREE.ShaderMaterial)) {
    throw new Error('the field does not use a shader material')
  }
  const attr = (name: string) => {
    const a = geometry.getAttribute(name)
    if (!(a instanceof THREE.BufferAttribute)) throw new Error(`no ${name}`)
    return a
  }
  return { api, scene, points, geometry, material, attr, time, first }
}

/** The shader's morph progress for one particle, as FIELD_VERT computes it. */
export const morphProgress = ({
  t,
  seed,
  speed,
  spread,
}: {
  t: number
  seed: number
  speed: number
  spread: number
}) => {
  const e = Math.min(Math.max(t * speed - seed * spread, 0), 1)
  return e * e * (3 - 2 * e)
}

/** The largest absolute difference between two equally long arrays. */
export const maxDiff = ({
  a,
  b,
}: {
  a: ArrayLike<number>
  b: ArrayLike<number>
}) => {
  let m = a.length === b.length ? 0 : Number.POSITIVE_INFINITY
  for (let n = 0; n < a.length; n++) {
    m = Math.max(m, Math.abs((a[n] ?? 0) - (b[n] ?? 0)))
  }
  return m
}
