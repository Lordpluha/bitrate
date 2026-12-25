import type { SceneId } from '../../model/scenes'
import { createLayouts, FIELD_COUNT } from './layouts'

/** One particle: board x, board y and depth. */
export type Particle = readonly [number, number, number]

/** An axis-aligned outline in board pixels. */
export type Frame = { x: number; y: number; w: number; h: number }

/** The side of a frame a particle sits on. */
export type Edge = 'top' | 'right' | 'bottom' | 'left'

/** Float32 storage loses a little precision on board-sized values. */
export const EPS = 0.01

const layouts = createLayouts()

/** Particle `i` of a scene's layout. */
export const at = ({ scene, i }: { scene: SceneId; i: number }): Particle => {
  const a = layouts[scene]
  const value = (k: number) => a[i * 3 + k] ?? Number.NaN
  return [value(0), value(1), value(2)]
}

/** Particle indices `from` (inclusive) to `to` (exclusive). */
export const indices = ({
  from = 0,
  to = FIELD_COUNT,
}: {
  from?: number
  to?: number
} = {}) => Array.from({ length: to - from }, (_, k) => from + k)

/** Smallest and largest of a list. */
export const spread = (values: readonly number[]) => ({
  min: Math.min(...values),
  max: Math.max(...values),
})

/** The side of `frame` a point lies on, or null when it is off the outline. */
export const edgeOf = ({
  p: [x, y],
  frame,
}: {
  p: Particle
  frame: Frame
}): Edge | null => {
  const inX = x >= frame.x - EPS && x <= frame.x + frame.w + EPS
  const inY = y >= frame.y - EPS && y <= frame.y + frame.h + EPS
  if (inX && Math.abs(y - frame.y) < EPS) return 'top'
  if (inY && Math.abs(x - (frame.x + frame.w)) < EPS) return 'right'
  if (inX && Math.abs(y - (frame.y + frame.h)) < EPS) return 'bottom'
  if (inY && Math.abs(x - frame.x) < EPS) return 'left'
  return null
}

/** How many of the scene's particles `ids` sit on each side of `frame` (null: off it). */
export const edgeCounts = ({
  scene,
  ids,
  frame,
}: {
  scene: SceneId
  ids: readonly number[]
  frame: Frame
}) => {
  const counts = new Map<Edge | null, number>()
  for (const i of ids) {
    const edge = edgeOf({ p: at({ scene, i }), frame })
    counts.set(edge, (counts.get(edge) ?? 0) + 1)
  }
  return counts
}

/** Signed angle in (-π, π]. */
export const wrapAngle = (a: number) => {
  const t = (((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  return t - Math.PI
}
