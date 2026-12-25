import * as THREE from 'three'
import type { PaletteToken } from '../palette'
import type { Look } from './looks'
import { createSignal } from './signal'
import type { BoardFit, StageKit } from './types'

/** Tween variables as the signal passes them to `gsap.to`. */
export type TweenVars = {
  duration?: number
  ease?: string
  overwrite?: boolean | 'auto'
  onComplete?: () => void
  [key: string]: unknown
}

/** Every `gsap.to` call, in order, instead of a running animation. */
export const tweens: { target: object; vars: TweenVars }[] = []
/** Targets `gsap.isTweening` reports as busy. */
export const busy = new Set<object>()

/** Stands in for gsap: records tweens, answers `isTweening` from `busy`. */
export const fakeGsap = {
  to: (target: object, vars: TweenVars) => {
    tweens.push({ target, vars })
    return {}
  },
  isTweening: (target: object) => busy.has(target),
}

export const resetGsap = () => {
  tweens.length = 0
  busy.clear()
}

/** The tweens sent to one target, oldest first. */
export const tweensOf = ({ target }: { target: object }) =>
  tweens.filter((t) => t.target === target).map((t) => t.vars)

/** Distinct colours per palette token, so a test can tell which one a uniform got. */
export const SIGNAL_COLORS: Partial<Record<PaletteToken, string>> = {
  'purple-500': '#102030',
  'magenta-500': '#405060',
  'blue-500': '#708090',
  'blue-400': '#a0b0c0',
  'green-500': '#c0d0e0',
  'purple-400': '#e0f010',
}

export const tokenColor = (name: PaletteToken) =>
  new THREE.Color(SIGNAL_COLORS[name] ?? '#000000')

/** A look with every field distinct, overridable per test. */
export const look = (over: Partial<Look> = {}): Look => ({
  shape: 2,
  x: 300,
  y: 100,
  size: 200,
  rx: 0.3,
  rz: 0.1,
  amp: 0.45,
  twist: 0.7,
  c: ['blue-400', 'green-500', 'purple-400'],
  ...over,
})

/** Builds the signal on a real Three.js scene and exposes what the renderer would read. */
export const buildSignal = ({
  pixelRatio = 2,
  board = { k: 0.5, ox: 100, oy: 50, s: 2 },
}: {
  pixelRatio?: number
  board?: BoardFit
} = {}) => {
  const scene = new THREE.Scene()
  const kit: StageKit = {
    THREE,
    scene,
    color: tokenColor,
    board,
    toWorld: (sx, sy) => [sx, sy],
  }
  const api = createSignal({ kit, pixelRatio })
  const group = scene.children[0]
  const spin = group?.children[0]
  const surface = spin?.children.find(
    (c): c is THREE.Mesh => c instanceof THREE.Mesh,
  )
  const skin = spin?.children.find(
    (c): c is THREE.Points => c instanceof THREE.Points,
  )
  if (!group || !spin || !surface || !skin) {
    throw new Error('the signal was not added to the scene')
  }
  const surfMat = surface.material
  const ptsMat = skin.material
  if (
    !(surfMat instanceof THREE.ShaderMaterial) ||
    !(ptsMat instanceof THREE.ShaderMaterial)
  ) {
    throw new Error('the signal does not use shader materials')
  }
  /** A uniform's current value, as the surface shader reads it. */
  const uniform = ({ name }: { name: string }): unknown =>
    surfMat.uniforms[name]?.value
  const setUniform = ({ name, value }: { name: string; value: number }) => {
    const u = surfMat.uniforms[name]
    if (!u) throw new Error(`no uniform ${name}`)
    u.value = value
  }
  return {
    api,
    scene,
    group,
    spin,
    surface,
    skin,
    surfMat,
    ptsMat,
    uniform,
    setUniform,
  }
}

/** Sets the viewport jsdom reports. */
export const setViewport = ({ w, h }: { w: number; h: number }) => {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: h, configurable: true })
}
