import * as THREE from 'three'
import { vi } from 'vitest'
import type { EngineContext } from '../context'
import type { PaletteToken } from '../palette'
import { createPartners } from './partners'
import {
  FakeResizeObserver,
  MarkRecorder,
  recorders,
} from './partners.doubles.fixture'
import type { BoardFit, StageKit } from './types'

export { FakeResizeObserver, recorders } from './partners.doubles.fixture'

/** Palette colours the stage kit and the canvas tokens resolve to. */
export const HEX: Partial<Record<PaletteToken, string>> = {
  white: '#ffffff',
  'purple-900': '#3b0764',
  'magenta-500': '#d946ef',
  'purple-500': '#a855f7',
}

/** The zone box that makes the group's transform the identity once fully shown (unit 1 at k 1). */
const UNIT_BOX = { left: -4.8, top: -4.8, width: 9.6, height: 9.6 }

/** The ortho camera spans -10…10 on both axes of a 1000x1000 viewport. */
const clientOf = ({ x, y }: { x: number; y: number }) => ({
  clientX: (x + 10) * 50,
  clientY: (10 - y) * 50,
})

const realGetContext = Object.getOwnPropertyDescriptor(
  HTMLCanvasElement.prototype,
  'getContext',
)

/** Bound once, before any spy, so building twice in one test cannot make the spy call itself. */
const realGetComputedStyle = window.getComputedStyle.bind(window)

/** Builds the partner spheres on a real Three.js scene with a recording 2D canvas. */
export const buildPartners = ({
  canvas = true,
  font = '',
  board = { k: 1, ox: 0, oy: 0, s: 1 },
  toWorld = (sx, sy) => [sx, sy],
  box = UNIT_BOX,
  facing = true,
}: {
  canvas?: boolean
  font?: string
  board?: BoardFit
  toWorld?: StageKit['toWorld']
  box?: { left: number; top: number; width: number; height: number }
  /** false puts the camera behind the spheres' plane, so no pointer ray reaches it. */
  facing?: boolean
} = {}) => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('innerWidth', 1000)
  vi.stubGlobal('innerHeight', 1000)
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value(this: HTMLCanvasElement) {
      if (!canvas) return null
      const r = new MarkRecorder()
      recorders.set(this, r)
      return r
    },
  })
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
    const style = realGetComputedStyle(el)
    vi.spyOn(style, 'getPropertyValue').mockImplementation((name) => {
      if (name === '--font-display') return font
      const hit = Object.entries(HEX).find(([k]) => name === `--color-${k}`)
      return hit?.[1] ?? ''
    })
    return style
  })
  const root = document.createElement('div')
  const wrap = document.createElement('div')
  const zone = document.createElement('div')
  zone.id = 'partnerZone'
  wrap.append(zone)
  root.append(wrap)
  document.body.append(root)
  const rect = { ...box }
  vi.spyOn(zone, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(rect.left, rect.top, rect.width, rect.height),
  )
  const capture = vi.fn<(id: number) => void>()
  Object.defineProperty(zone, 'setPointerCapture', { value: capture })
  const controller = new AbortController()
  const ctx: EngineContext = {
    root,
    scenes: [],
    copy: (key) => key,
    reduce: false,
    tall: false,
    state: { index: 0, animating: false, dragging: false, intro: false },
    pointer: { nx: 0, ny: 0, listen: () => undefined },
    signal: controller.signal,
    onDispose: () => undefined,
  }
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100)
  camera.position.set(0, 0, facing ? 10 : -10)
  camera.updateMatrixWorld()
  const ballGeo = new THREE.SphereGeometry(1, 8, 8)
  const kit: StageKit = {
    THREE,
    scene,
    color: (name) => new THREE.Color(HEX[name] ?? '#000000'),
    board,
    toWorld,
  }
  const api = createPartners({ kit, ctx, camera, ballGeo })
  const group = scene.children.find((c) => c instanceof THREE.Group)
  if (!group) throw new Error('the partners group was not added to the scene')
  const balls = group.children.filter(
    (c): c is THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhysicalMaterial> =>
      c instanceof THREE.Mesh,
  )
  const pz = api.tweenTargets[0]
  if (!pz) throw new Error('no tween target')
  /** Fires a pointer event at a world point (the group space while it is the identity). */
  const fire = ({
    type,
    at = { x: 0, y: 0 },
    pointerId = 3,
  }: {
    type: string
    at?: { x: number; y: number }
    pointerId?: number
  }) => {
    const e = new PointerEvent(type)
    const { clientX, clientY } = clientOf(at)
    /* set after construction: event init may round fractional coordinates */
    Object.defineProperty(e, 'clientX', { value: clientX })
    Object.defineProperty(e, 'clientY', { value: clientY })
    Object.defineProperty(e, 'pointerId', { value: pointerId })
    zone.dispatchEvent(e)
  }
  return {
    api,
    pz,
    scene,
    group,
    balls,
    ballGeo,
    zone,
    wrap,
    rect,
    capture,
    controller,
    state: ctx.state,
    fire,
  }
}

export type Built = ReturnType<typeof buildPartners>

export const cleanupPartners = () => {
  if (realGetContext)
    Object.defineProperty(
      HTMLCanvasElement.prototype,
      'getContext',
      realGetContext,
    )
  FakeResizeObserver.last = undefined
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  document.body.replaceChildren()
}
