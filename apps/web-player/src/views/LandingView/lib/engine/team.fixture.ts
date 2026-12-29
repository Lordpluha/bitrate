import { vi } from 'vitest'
import { createPointerStore, type EngineContext } from './context'
import { mountTeam } from './team'
import { resetTeamGsap, teamGsap } from './team.gsap.fixture'

/** A pit at half the board size: the jar scale is 0.5 (left 90, right 350, top 44, bottom 344). */
const HALF_PIT = { width: 440, height: 360 } as const
/** The pit on screen: drawn at half its layout size, so one viewport pixel is two pit pixels. */
const PIT_RECT = { left: 100, top: 50, k: 0.5 } as const
/** Tall enough that top-of-pile bubbles get the card below, floor bubbles above. */
export const CARD_HEIGHT = 200

const MARKUP = `
  <section id="hero"></section>
  <section id="team">
    <div id="pit"><div id="jar"></div><button id="jarLid"></button><p id="jarHint"></p><div id="hc"></div></div>
  </section>
  <section id="cta"><footer class="footer"></footer></section>
`

const rect = ({
  left,
  top,
  width,
  height,
}: {
  left: number
  top: number
  width: number
  height: number
}): DOMRect => ({
  x: left,
  y: top,
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  toJSON: () => ({}),
})

const sized = ({ el, w, h }: { el: HTMLElement; w: number; h: number }) => {
  Object.defineProperty(el, 'offsetWidth', { configurable: true, value: w })
  Object.defineProperty(el, 'offsetHeight', { configurable: true, value: h })
}

const pick = (root: HTMLElement, selector: string) => {
  const el = root.querySelector<HTMLElement>(selector)
  if (!el) throw new Error(`fixture is missing ${selector}`)
  return el
}

type HarnessOptions = {
  reduce?: boolean
  scene?: 'hero' | 'team' | 'cta'
  pit?: { width: number; height: number }
  hint?: boolean
}

/** Mounts the team jar on a fresh landing root with fake layout and a recording gsap. */
export const mountTeamHarness = ({
  reduce = false,
  scene = 'team',
  pit: pitSize = HALF_PIT,
  hint = true,
}: HarnessOptions = {}) => {
  resetTeamGsap()
  const root = document.createElement('div')
  root.innerHTML = MARKUP
  if (!hint) root.querySelector('#jarHint')?.remove()
  document.body.append(root)
  const pit = pick(root, '#pit')
  const hc = pick(root, '#hc')
  const jar = pick(root, '#jar')
  const lid = pick(root, '#jarLid')
  const footer = pick(root, '.footer')
  sized({ el: pit, w: pitSize.width, h: pitSize.height })
  sized({ el: hc, w: 290, h: CARD_HEIGHT })
  pit.getBoundingClientRect = () =>
    rect({
      left: PIT_RECT.left,
      top: PIT_RECT.top,
      width: pitSize.width * PIT_RECT.k,
      height: pitSize.height * PIT_RECT.k,
    })
  const layout = { footerTop: 600 }
  footer.getBoundingClientRect = () =>
    rect({ left: 0, top: layout.footerTop, width: 1024, height: 100 })
  jar.setPointerCapture = vi.fn()
  lid.setPointerCapture = vi.fn()
  const vibrate = vi.fn<(pattern: VibratePattern) => boolean>()
  Object.defineProperty(navigator, 'vibrate', {
    configurable: true,
    value: vibrate,
  })
  const scenes = [...root.querySelectorAll<HTMLElement>('section')]
  const controller = new AbortController()
  const disposers: (() => void)[] = []
  const ctx: EngineContext = {
    root,
    scenes,
    copy: (key) => `copy:${key}`,
    reduce,
    tall: false,
    state: {
      index: scenes.findIndex((s) => s.id === scene),
      animating: false,
      dragging: false,
      intro: false,
    },
    pointer: createPointerStore({ signal: controller.signal }),
    signal: controller.signal,
    onDispose: (fn) => {
      disposers.push(fn)
    },
  }
  const api = mountTeam(ctx)
  const balls = [...pit.querySelectorAll<HTMLDivElement>('.ball')]
  const loose = pick(root, '.loose')
  const dispose = () => {
    controller.abort()
    for (const fn of disposers) fn()
  }
  const teardown = () => {
    dispose()
    root.remove()
    Reflect.deleteProperty(navigator, 'vibrate')
  }
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) for (const fn of teamGsap.ticks) fn()
  }
  const setScene = (id: 'hero' | 'team' | 'cta') => {
    ctx.state.index = scenes.findIndex((s) => s.id === id)
  }
  return {
    root,
    ctx,
    api,
    pit,
    hc,
    jar,
    lid,
    hint: root.querySelector<HTMLElement>('#jarHint'),
    loose,
    balls,
    layout,
    vibrate,
    dispose,
    teardown,
    tick,
    setScene,
  }
}

/** Dispatches a pointer event with a position; returns it so `defaultPrevented` can be read. */
export const pointer = ({
  target,
  type,
  x = 0,
  y = 0,
  detail = 1,
}: {
  target: EventTarget
  type: string
  x?: number
  y?: number
  detail?: number
}) => {
  const e = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    detail,
  })
  target.dispatchEvent(e)
  return e
}

/** A bubble's centre and radius as last rendered (`translate(x - r, y - r)`). */
export const ballAt = (el: HTMLElement) => {
  const r = Number.parseFloat(el.style.width) / 2
  const m = /translate\((-?[\d.e+-]+)px, (-?[\d.e+-]+)px\)/.exec(
    el.style.transform,
  )
  if (!m) return null
  return { x: Number(m[1]) + r, y: Number(m[2]) + r, r }
}
