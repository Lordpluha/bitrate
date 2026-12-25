import type { EngineContext } from './context'

/** One `fillRect` call with the paint state the canvas had at that moment. */
export type Bar = {
  x: number
  y: number
  width: number
  height: number
  fillStyle: string
  globalAlpha: number
}

/** Records what the spectrum code paints, in place of jsdom's missing 2D context. */
export class RecordingContext {
  fillStyle = '#000'
  globalAlpha = 1
  readonly bars: Bar[] = []
  readonly clears: number[][] = []

  clearRect(...args: number[]) {
    this.clears.push(args)
  }

  fillRect(x: number, y: number, width: number, height: number) {
    this.bars.push({
      x,
      y,
      width,
      height,
      fillStyle: this.fillStyle,
      globalAlpha: this.globalAlpha,
    })
  }
}

type CanvasOptions = {
  bars?: string
  tall?: boolean
  width?: number
  height?: number
  /** Makes `getContext('2d')` fail, as in a browser without 2D canvas. */
  noContext?: boolean
}

/** A `canvas.spec` with a fixed CSS size and a recording 2D context. */
export const specCanvas = ({
  bars,
  tall = false,
  width = 100,
  height = 40,
  noContext = false,
}: CanvasOptions = {}) => {
  const ctx = new RecordingContext()
  const c = document.createElement('canvas')
  c.className = 'spec'
  if (bars !== undefined) c.dataset.bars = bars
  if (tall) c.dataset.tall = '1'
  Object.defineProperty(c, 'clientWidth', { value: width })
  Object.defineProperty(c, 'clientHeight', { value: height })
  Object.defineProperty(c, 'getContext', {
    value: (kind: string) => (kind === '2d' && !noContext ? ctx : null),
  })
  return { c, ctx }
}

/** Wraps a node in a `.scene`, active (on screen) unless told otherwise. */
export const inScene = ({
  child,
  active = true,
}: {
  child: Element
  active?: boolean
}) => {
  const scene = document.createElement('section')
  scene.className = active ? 'scene is-active' : 'scene'
  scene.appendChild(child)
  return scene
}

/** The landing root holding the given nodes, as the engine context sees it. */
export const engineContext = (...children: Element[]) => {
  const root = document.createElement('div')
  for (const child of children) root.appendChild(child)
  const ctx: Pick<EngineContext, 'root'> = { root }
  return ctx as EngineContext
}
