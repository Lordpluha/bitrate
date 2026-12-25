import { gsap } from 'gsap'
import * as THREE from 'three'
import { vi } from 'vitest'
import type { EngineContext } from '../context'
import { CRADLE } from '../cradlePhysics'
import type { PaletteToken } from '../palette'
import { createCradle } from './cradle'
import type { StageKit } from './types'

/** Specs mock `gsap` with `{ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }`. */
export const tweens = {
  to: () => vi.mocked(gsap.to),
  killTweensOf: () => vi.mocked(gsap.killTweensOf),
}

/** Palette colours the stage kit hands out. */
export const HEX: Partial<Record<PaletteToken, string>> = {
  'neutral-400': '#a3a3a3',
  'neutral-700': '#404040',
  white: '#ffffff',
  'purple-400': '#c084fc',
}
/** The slot's on-screen box. */
export const SLOT_BOX = new DOMRect(100, 50, 300, 200)
/** Where `toWorld` puts the slot's top centre. */
export const WORLD = { x: 0.5, y: 1 } as const
/** World units per pixel: a fully shown desktop cradle is drawn at scale 1.5. */
export const PX_K = (1.5 * (CRADLE.gap * 4 + 2.4)) / SLOT_BOX.width

class FakeResizeObserver {
  static last: FakeResizeObserver | undefined
  readonly observed: (Element | null)[] = []
  disconnected = false
  constructor(readonly callback: () => void) {
    FakeResizeObserver.last = this
  }
  observe(el: Element | null) {
    this.observed.push(el)
  }
  disconnect() {
    this.disconnected = true
  }
}

export const lastObserver = () => {
  const o = FakeResizeObserver.last
  if (!o) throw new Error('no ResizeObserver was created')
  return o
}

/** Mounts a cradle in a `.scene` (or a plain parent, or none) with a perspective camera. */
export const mountCradle = ({
  inScene = true,
  parent = true,
}: {
  inScene?: boolean
  parent?: boolean
} = {}) => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1024 / 768, 0.1, 100)
  camera.position.set(0, 0, 20)
  camera.updateMatrixWorld()
  const ballGeo = new THREE.SphereGeometry(1, 8, 8)
  const toWorld = vi.fn<(sx: number, sy: number) => [number, number]>(() => [
    WORLD.x,
    WORLD.y,
  ])
  const kit: StageKit = {
    THREE,
    scene,
    color: (name) => new THREE.Color(HEX[name] ?? '#000000'),
    board: { k: PX_K, ox: 0, oy: 0, s: 1 },
    toWorld,
  }
  const slot = document.createElement('div')
  const holder = document.createElement(inScene ? 'section' : 'div')
  if (inScene) holder.className = 'scene'
  if (parent) holder.append(slot)
  document.body.append(holder)
  const area = inScene ? holder : slot
  const capture = vi.fn<(id: number) => void>()
  Object.defineProperty(area, 'setPointerCapture', { value: capture })
  const box = vi.spyOn(slot, 'getBoundingClientRect').mockReturnValue(SLOT_BOX)
  const controller = new AbortController()
  const ctx: Pick<EngineContext, 'signal' | 'state'> = {
    signal: controller.signal,
    state: { index: 0, animating: false, dragging: false, intro: false },
  }
  const api = createCradle({
    kit,
    ctx: ctx as EngineContext,
    camera,
    ballGeo,
    slot,
  })
  const group = scene.children[0]
  const rig = group?.children[0]
  if (!group || !rig) throw new Error('the cradle was not added to the scene')
  const meshes = rig.children.filter((c) => c instanceof THREE.Mesh)
  return {
    api,
    scene,
    camera,
    toWorld,
    slot,
    holder,
    area,
    capture,
    box,
    controller,
    state: ctx.state,
    group,
    rig,
    balls: meshes.filter((m) => m.geometry === ballGeo),
    bars: meshes.filter((m) => m.geometry !== ballGeo),
    strings: rig.children.filter((c) => c instanceof THREE.Line),
  }
}

export type Mounted = ReturnType<typeof mountCradle>

/** The tweened state object (`appear` 0…1). */
export const appearance = (m: Mounted) => {
  const target = m.api.tweenTargets[0]
  if (!target) throw new Error('the cradle exposes no tween target')
  return target
}

/** Shows the cradle, lets it finish springing in and lays it out once (no time passes). */
export const showCradle = (m: Mounted, appear = 1) => {
  m.api.show(true)
  appearance(m).appear = appear
  m.api.frame(0)
  m.scene.updateMatrixWorld()
}

export const cleanupCradle = () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  document.body.replaceChildren()
}
