import * as THREE from 'three'
import { angleFor, CRADLE } from '../cradlePhysics'
import type { Mounted } from './cradle.fixture'

const toScreen = (v: THREE.Vector3, camera: THREE.Camera) => {
  const p = v.clone().project(camera)
  return {
    x: ((p.x + 1) / 2) * window.innerWidth,
    y: ((1 - p.y) / 2) * window.innerHeight,
  }
}

/** A ball's centre and radius in client pixels. */
export const ballOnScreen = (m: Mounted, i: number) => {
  const ball = m.balls[i]
  if (!ball) throw new Error(`no ball ${i}`)
  m.scene.updateMatrixWorld()
  const centre = ball.getWorldPosition(new THREE.Vector3())
  const c = toScreen(centre, m.camera)
  const edge = toScreen(
    centre.clone().add(new THREE.Vector3(m.group.scale.x, 0, 0)),
    m.camera,
  )
  return { x: c.x, y: c.y, r: Math.abs(edge.x - c.x) }
}

/** Client x of a point on the row's axis, given in rig units. */
export const rowOnScreen = (m: Mounted, x: number) => {
  m.scene.updateMatrixWorld()
  return toScreen(
    m.rig.localToWorld(new THREE.Vector3(x, -CRADLE.len, 0)),
    m.camera,
  ).x
}

/** Rig x of ball `i` when it is held at row position `x`. */
export const heldX = (i: number, x: number) =>
  (i - 2) * CRADLE.gap + Math.sin(angleFor(i, x)) * CRADLE.len

/** The row's outer pivots, where the pointer maps to the row exactly. */
export const SPAN = CRADLE.gap * 2

/** Dispatches a pointer event; returns whether the default action survived. */
export const fire = ({
  target,
  type,
  x,
  y,
  pointerType = 'mouse',
}: {
  target: EventTarget
  type: string
  x: number
  y: number
  pointerType?: string
}) => {
  const e = new PointerEvent(type, {
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
  })
  Object.defineProperty(e, 'pointerId', { value: 9 })
  Object.defineProperty(e, 'pointerType', { value: pointerType })
  return target.dispatchEvent(e)
}
