import * as THREE from 'three'

/**
 * The partner spheres' motion model, restated for the specs: a spring to the centre (3.2/s²),
 * exponential drag (2.2/s), a held sphere chasing the pointer (14/s), a free one pushed off the
 * pointer within 1.1 of its rim, depth clamped to ±2.5, rolling and speed squash (≤12%).
 */
export type Body = {
  p: THREE.Vector3
  v: THREE.Vector3
  r: number
  rx: number
  ry: number
  scale: THREE.Vector3
}

/** A sphere as built and scattered: thrown from its spot on the 6.5 x 5.5 ellipse at speed 4. */
export const bodyAt = ({
  position,
  r,
  rotation,
}: {
  position: THREE.Vector3
  r: number
  rotation: THREE.Euler
}): Body => {
  const c = position.x / 6.5
  const s = position.y / 5.5
  return {
    p: position.clone(),
    v: new THREE.Vector3(-c * 4, -s * 4, 0),
    r,
    rx: rotation.x,
    ry: rotation.y,
    scale: new THREE.Vector3(r, r, r),
  }
}

/** One physics sub-step of length `h`; collisions are mocked out by the specs. */
export const substep = ({
  bodies,
  h,
  pointer = null,
  held = null,
}: {
  bodies: Body[]
  h: number
  pointer?: THREE.Vector3 | null
  held?: Body | null
}) => {
  for (const b of bodies) {
    b.v.x -= 3.2 * h * b.p.x
    b.v.y -= 3.2 * h * b.p.y
    b.v.z -= 3.2 * h * b.p.z
    b.v.multiplyScalar(Math.exp(-2.2 * h))
    if (pointer && held === b) {
      b.v.set((pointer.x - b.p.x) * 14, (pointer.y - b.p.y) * 14, -b.p.z * 4)
    } else if (pointer) {
      const dx = b.p.x - pointer.x
      const dy = b.p.y - pointer.y
      const d = Math.hypot(dx, dy) || 1e-4
      const reach = b.r + 1.1
      if (d < reach) {
        const k = (reach - d) / d
        b.p.x += dx * k * 0.5
        b.p.y += dy * k * 0.5
        b.v.x += dx * k * 9
        b.v.y += dy * k * 9
      }
    }
  }
  for (const b of bodies) {
    b.p.x += b.v.x * h
    b.p.y += b.v.y * h
    b.p.z = Math.min(2.5, Math.max(-2.5, b.p.z + b.v.z * h))
    b.ry += (b.v.x * h) / b.r
    b.rx -= (b.v.y * h) / b.r
    const sq = 1 + Math.min(0.12, b.v.length() * 0.006)
    b.scale.set(b.r * sq, b.r / sq, b.r * sq)
  }
}
