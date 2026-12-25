import { vi } from 'vitest'
import { createPointerStore, type EngineContext } from './context'

type Tween = (value: number) => void
type QuickToVars = { duration: number; ease: string }

/** Every `gsap.quickTo` the cursor made, by element and property, with its last target value. */
export const tweens = new Map<
  Element,
  Record<string, { vars: QuickToVars; values: number[] }>
>()

/** Stands in for `gsap.quickTo`: records the values the cursor sends instead of animating. */
export const fakeQuickTo = (
  el: Element,
  prop: string,
  vars: QuickToVars,
): Tween => {
  const entry = { vars, values: [] as number[] }
  tweens.set(el, { ...tweens.get(el), [prop]: entry })
  return (value) => {
    entry.values.push(value)
  }
}

/** The last x/y a part of the cursor was sent to (`undefined` when it was never moved). */
export const lastPosition = (el: Element | null) => {
  const props = el ? tweens.get(el) : undefined
  return {
    x: props?.x?.values.at(-1),
    y: props?.y?.values.at(-1),
  }
}

/** Gives an element a fixed layout box (jsdom lays nothing out). */
export const setBox = ({
  el,
  left,
  top,
  width,
  height,
}: {
  el: Element
  left: number
  top: number
  width: number
  height: number
}) => {
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(left, top, width, height),
  )
}

/** Moves the pointer over `target`, as a mouse unless another pointer type is given. */
export const moveOver = ({
  target,
  x = 0,
  y = 0,
  pointerType = 'mouse',
}: {
  target: EventTarget
  x?: number
  y?: number
  pointerType?: string
}) => {
  const e = new PointerEvent('pointermove', {
    bubbles: true,
    clientX: x,
    clientY: y,
  })
  Object.defineProperty(e, 'pointerType', { value: pointerType })
  target.dispatchEvent(e)
}

/** Mounts the cursor into a fresh landing root on a fine-pointer (or touch) screen. */
export const mountCursorHarness = ({
  mount,
  fine = true,
  reduce = false,
}: {
  mount: (ctx: EngineContext) => void
  fine?: boolean
  reduce?: boolean
}) => {
  tweens.clear()
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) => ({ matches: fine, media })),
  )
  const root = document.createElement('div')
  document.body.append(root)
  const controller = new AbortController()
  const disposers: (() => void)[] = []
  const ctx: EngineContext = {
    root,
    scenes: [],
    copy: (key) => `copy:${key}`,
    reduce,
    tall: false,
    state: { index: 0, animating: false, dragging: false, intro: false },
    pointer: createPointerStore({ signal: controller.signal }),
    signal: controller.signal,
    onDispose: (fn) => {
      disposers.push(fn)
    },
  }
  mount(ctx)
  const cur = root.querySelector('.cur')
  const part = (cls: string) => root.querySelector(`.${cls}`)
  const dispose = () => {
    controller.abort()
    for (const fn of disposers) fn()
  }
  const teardown = () => {
    dispose()
    root.remove()
    document.documentElement.classList.remove('has-cursor')
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  }
  return { root, cur, part, dispose, teardown }
}

export type CursorHarness = ReturnType<typeof mountCursorHarness>
