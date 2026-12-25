import { vi } from 'vitest'
import type { EngineContext } from './context'

type TickerFn = (time: number) => void

/** Stands in for `gsap.ticker`: keeps the callbacks so a test can run frames by hand. */
export const ticker = {
  fns: new Set<TickerFn>(),
  ratio: 1,
  add(fn: TickerFn) {
    ticker.fns.add(fn)
  },
  remove(fn: TickerFn) {
    ticker.fns.delete(fn)
  },
  deltaRatio: () => ticker.ratio,
  /** Runs one frame of every registered callback. */
  frame(time = 0) {
    for (const fn of ticker.fns) fn(time)
  },
  reset() {
    ticker.fns.clear()
    ticker.ratio = 1
  },
}

/** One filled dot with the paint state the canvas had when it was filled. */
export type Dot = {
  x: number
  y: number
  radius: number
  start: number
  end: number
  fillStyle: string
  globalAlpha: number
}

/** Records what the particle field paints, in place of jsdom's missing 2D context. */
export class DotRecorder {
  globalAlpha = 1
  fillWrites = 0
  readonly dots: Dot[] = []
  readonly clears: number[][] = []
  readonly transforms: number[][] = []
  #fill = '#000'
  #path: Omit<Dot, 'fillStyle' | 'globalAlpha'> | null = null

  get fillStyle() {
    return this.#fill
  }

  set fillStyle(value: string) {
    this.fillWrites++
    this.#fill = value
  }

  clearRect(...args: number[]) {
    this.clears.push(args)
  }

  setTransform(...args: number[]) {
    this.transforms.push(args)
  }

  beginPath() {
    this.#path = null
  }

  arc(x: number, y: number, radius: number, start: number, end: number) {
    this.#path = { x, y, radius, start, end }
  }

  fill() {
    if (!this.#path) return
    this.dots.push({
      ...this.#path,
      fillStyle: this.#fill,
      globalAlpha: this.globalAlpha,
    })
  }
}

/** A canvas whose 2D context is the given recorder (`null`: no 2D canvas at all). */
export const recordingCanvas = ({
  recorder,
}: {
  recorder: DotRecorder | null
}) => {
  const canvas = document.createElement('canvas')
  Object.defineProperty(canvas, 'getContext', {
    value: (kind: string) => (kind === '2d' ? recorder : null),
  })
  return canvas
}

/** Palette tokens resolve to these colours, so each ink is told apart on the canvas. */
export const INKS = {
  'magenta-500': '#ff0080',
  'blue-500': '#0040ff',
  'purple-400': '#a060ff',
} as const

export const stubViewport = ({
  width,
  height,
  dpr,
}: {
  width: number
  height: number
  dpr: number
}) => {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  vi.stubGlobal('devicePixelRatio', dpr)
  const real = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
    const style = real(el)
    vi.spyOn(style, 'getPropertyValue').mockImplementation(
      (name) =>
        Object.entries(INKS).find(([k]) => name === `--color-${k}`)?.[1] ?? '',
    )
    return style
  })
}

/** A landing engine context with a hand-run teardown and the partners scene in the list. */
export const engineHarness = ({
  reduce = false,
  nx = 0,
  ny = 0,
}: {
  reduce?: boolean
  nx?: number
  ny?: number
} = {}) => {
  const root = document.createElement('div')
  document.body.append(root)
  const controller = new AbortController()
  const disposers: (() => void)[] = []
  const scene = (id: string) => {
    const el = document.createElement('section')
    el.id = id
    return el
  }
  const ctx: EngineContext = {
    root,
    scenes: [scene('hero'), scene('partners')],
    copy: (key) => `copy:${key}`,
    reduce,
    tall: false,
    state: { index: 1, animating: false, dragging: false, intro: false },
    pointer: { nx, ny, listen: () => undefined },
    signal: controller.signal,
    onDispose: (fn) => {
      disposers.push(fn)
    },
  }
  const dispose = () => {
    controller.abort()
    for (const fn of disposers) fn()
  }
  const teardown = () => {
    dispose()
    root.remove()
    ticker.reset()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  }
  return { ctx, root, dispose, teardown }
}
