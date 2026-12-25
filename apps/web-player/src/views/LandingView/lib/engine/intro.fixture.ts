import { vi } from 'vitest'
import type { EngineContext } from './context'

/** The mark's path strings, copied from intro.ts (not exported there). */
export const SPINE_A =
  'M 405 152 C 430 200 470 211 560 211 L 900 211 C 1010 211 1050 280 1050 350 C 1050 430 990 493 900 493 L 720 493 C 560 493 470 600 425 780'
export const SPINE_B =
  'M 860 493 C 1000 493 1050 560 1050 650 C 1050 750 990 805 900 805 L 640 805 C 580 805 540 830 512 868'
export const CONNECT_PATH =
  'C 470 660 640 610 760 560 C 820 535 845 505 860 493'
export const A_REST =
  'L 900 211 C 1010 211 1050 280 1050 350 C 1050 430 990 493 900 493 L 720 493 C 560 493 470 600 425 780'
export const B_HEAD_PATH =
  'C 1000 493 1050 560 1050 650 C 1050 750 990 805 900 805 L 640 805'

/** Fake path lengths: every measured piece of the route gets its own round number. */
export const LEN = {
  logo: 2000,
  lead: 100,
  out: 200,
  total: 1000,
  spineA: 600,
  spineB: 400,
  connect: 50,
  aTip: 120,
  aRest: 450,
  bHead: 300,
} as const

const BY_D = new Map<string, number>([
  [SPINE_A, LEN.spineA],
  [SPINE_B, LEN.spineB],
  [`M 425 780 ${CONNECT_PATH}`, LEN.connect],
  ['M 405 152 C 430 200 470 211 560 211', LEN.aTip],
  [`M 560 211 ${A_REST}`, LEN.aRest],
  [`M 860 493 ${B_HEAD_PATH}`, LEN.bHead],
])

const lengthOf = ({ el }: { el: Element }) => {
  if (el.id === 'bitrate-logo') return LEN.logo
  const stroke = el.getAttribute('stroke')
  if (stroke === 'url(#gi-intro)') return LEN.lead
  if (stroke === 'url(#go-intro)') return LEN.out
  if (stroke === 'none') return LEN.total
  return BY_D.get(el.getAttribute('d') ?? '') ?? Number.NaN
}

/** One recorded gsap call. */
export type GsapCall = {
  method: string
  target: unknown
  vars: Record<string, unknown>
  to?: Record<string, unknown>
  position?: number
}

/** Every gsap call the intro made, in order; `kills` counts timeline kills. */
export const gsapLog = { calls: [] as GsapCall[], kills: 0 }

/** A gsap stand-in that only records calls (wired with vi.mock in each spec). */
export const fakeGsap = {
  timeline: () => {
    const tl = {
      set: (target: unknown, vars: Record<string, unknown>, position: number) =>
        gsapLog.calls.push({ method: 'tl.set', target, vars, position }),
      to: (target: unknown, vars: Record<string, unknown>, position: number) =>
        gsapLog.calls.push({ method: 'tl.to', target, vars, position }),
      fromTo: (
        target: unknown,
        vars: Record<string, unknown>,
        to: Record<string, unknown>,
        position: number,
      ) =>
        gsapLog.calls.push({ method: 'tl.fromTo', target, vars, to, position }),
      kill: () => {
        gsapLog.kills += 1
      },
    }
    return tl
  },
  from: (target: unknown, vars: Record<string, unknown>) =>
    gsapLog.calls.push({ method: 'from', target, vars }),
  to: (target: unknown, vars: Record<string, unknown>) =>
    gsapLog.calls.push({ method: 'to', target, vars }),
}

/** The single ResizeObserver the intro created. */
export const observers: FakeResizeObserver[] = []

class FakeResizeObserver {
  readonly observed: Element[] = []
  disconnected = false
  constructor(readonly callback: () => void) {
    observers.push(this)
  }
  observe(el: Element) {
    this.observed.push(el)
  }
  disconnect() {
    this.disconnected = true
  }
}

type GeometryProto = {
  getTotalLength?: () => number
  getPointAtLength?: (l: number) => { x: number; y: number }
}

/** Gives jsdom SVG elements fake geometry; returns the undo step. */
export const installSvgGeometry = () => {
  gsapLog.calls.length = 0
  gsapLog.kills = 0
  observers.length = 0
  const proto: SVGElement & GeometryProto = SVGElement.prototype
  proto.getTotalLength = function (this: Element) {
    return lengthOf({ el: this })
  }
  proto.getPointAtLength = (l: number) => ({ x: l, y: l / 2 })
  vi.stubGlobal('SVGGeometryElement', SVGElement)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  return () => {
    delete proto.getTotalLength
    delete proto.getPointAtLength
    vi.unstubAllGlobals()
    document.body.replaceChildren()
    sessionStorage.clear()
  }
}

/** Adds the `#bitrate-logo` symbol path the intro traces (or a plain element when `geometry` is false). */
export const addLogo = ({ geometry = true }: { geometry?: boolean } = {}) => {
  const logo = geometry
    ? document.createElementNS('http://www.w3.org/2000/svg', 'path')
    : document.createElement('div')
  logo.id = 'bitrate-logo'
  document.body.appendChild(logo)
}

type IntroOptions = {
  intro?: boolean
  canvas?: boolean
  reduce?: boolean
  width?: number
  height?: number
}

/** A landing root with the intro overlay and an engine context around it. */
export const introContext = ({
  intro = true,
  canvas = true,
  reduce = false,
  width = 2000,
  height = 1000,
}: IntroOptions = {}) => {
  const root = document.createElement('div')
  const overlay = document.createElement('div')
  overlay.className = 'intro'
  overlay.innerHTML = '<b>Bitrate</b><span class="mono">2026</span>'
  const el = document.createElement('div')
  el.className = 'intro-ll'
  el.innerHTML = '<i>placeholder</i>'
  Object.defineProperty(el, 'clientWidth', { value: width, writable: true })
  Object.defineProperty(el, 'clientHeight', { value: height, writable: true })
  if (canvas) overlay.appendChild(el)
  if (intro) root.appendChild(overlay)
  document.body.appendChild(root)
  const disposers: (() => void)[] = []
  const ctx: Pick<EngineContext, 'root' | 'reduce' | 'state' | 'onDispose'> = {
    root,
    reduce,
    state: { index: 0, animating: false, dragging: false, intro: false },
    onDispose: (fn) => disposers.push(fn),
  }
  return { ctx: ctx as EngineContext, overlay, el, disposers }
}

/** The recorded call matching `method`, target and an optional vars key. */
export const findCall = ({
  method,
  target,
  key,
}: {
  method: string
  target?: unknown
  key?: string
}) => {
  const call = gsapLog.calls.find(
    (c) =>
      c.method === method &&
      (target === undefined || c.target === target) &&
      (key === undefined || key in c.vars),
  )
  if (!call) throw new Error(`no ${method} call`)
  return call
}

/** Every number in an SVG path or attribute string. */
export const nums = ({ text }: { text: string | null | undefined }) =>
  (text ?? '').match(/-?\d+(\.\d+)?(e-?\d+)?/g)?.map(Number) ?? []
