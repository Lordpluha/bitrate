import { vi } from 'vitest'
import { createPointerStore, type EngineContext } from './context'

type QuickToVars = { duration?: number; ease?: string }
type TweenVars = Record<string, number | string>
type FakeTween = { target: Element | null; vars: TweenVars; kill: () => void }

/** Every `gsap.quickTo` made, by element (or `null`) and property, with the values sent to it. */
export const quickTos = new Map<
  Element | null,
  Record<string, { vars: QuickToVars; values: number[] }>
>()

/** Every `gsap.to` tween started, in order. */
export const tos: FakeTween[] = []

/** Stands in for `gsap.quickTo`: records the values instead of animating. */
const fakeQuickTo = (el: Element | null, prop: string, vars: QuickToVars) => {
  const entry = { vars, values: [] as number[] }
  quickTos.set(el, { ...quickTos.get(el), [prop]: entry })
  return (value: number) => {
    entry.values.push(value)
  }
}

/** Stands in for `gsap.to`: records the tween and hands back a killable stub. */
const fakeTo = (target: Element | null, vars: TweenVars): FakeTween => {
  const tween = { target, vars, kill: vi.fn() }
  tos.push(tween)
  return tween
}

export const fakeGsap = { quickTo: fakeQuickTo, to: fakeTo }

/** Values sent to one property of an element (empty when it never moved). */
export const sent = ({ el, prop }: { el: Element | null; prop: string }) =>
  quickTos.get(el)?.[prop]?.values ?? []

/** Gives an element a fixed layout box (jsdom lays nothing out). */
export const setBox = ({
  el,
  ...box
}: {
  el: Element
  left: number
  top: number
  width: number
  height: number
}) => {
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(box.left, box.top, box.width, box.height),
  )
}

/** Dispatches a pointer event of `type` at (x, y) on `target`. */
export const pointerAt = ({
  target,
  type = 'pointermove',
  x = 0,
  y = 0,
}: {
  target: EventTarget
  type?: string
  x?: number
  y?: number
}) => {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y }),
  )
}

const setWindowSize = ({
  width,
  height,
}: {
  width: number
  height: number
}) => {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: width,
  })
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: height,
  })
}

/** Builds a landing root from `markup` and a context on a 1000×800 window; mount it yourself. */
export const pointerHarness = ({
  markup = '',
  hover = true,
  reduce = false,
  scenes = ['hero'],
  width = 1000,
}: {
  markup?: string
  hover?: boolean
  reduce?: boolean
  scenes?: string[]
  width?: number
} = {}) => {
  quickTos.clear()
  tos.length = 0
  const original = { width: window.innerWidth, height: window.innerHeight }
  setWindowSize({ width, height: 800 })
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) => ({
      matches: hover && media === '(hover: hover)',
      media,
    })),
  )
  const root = document.createElement('div')
  root.innerHTML = markup
  document.body.append(root)
  const controller = new AbortController()
  const ctx: EngineContext = {
    root,
    scenes: scenes.map((id) => {
      const scene = document.createElement('section')
      scene.id = id
      return scene
    }),
    copy: (key) => `copy:${key}`,
    reduce,
    tall: false,
    state: { index: 0, animating: false, dragging: false, intro: false },
    pointer: createPointerStore({ signal: controller.signal }),
    signal: controller.signal,
    onDispose: () => {},
  }
  const find = (selector: string) => {
    const el = root.querySelector(selector)
    if (!el) throw new Error(`missing ${selector}`)
    return el
  }
  const teardown = () => {
    controller.abort()
    root.remove()
    setWindowSize(original)
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  }
  return { ctx, root, find, abort: () => controller.abort(), teardown }
}

export type PointerHarness = ReturnType<typeof pointerHarness>
