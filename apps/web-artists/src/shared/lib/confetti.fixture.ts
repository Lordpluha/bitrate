import { vi } from 'vitest'

/** What one `fillRect` drew, with the context state at that moment. */
export interface DrawnPiece {
  rect: [number, number, number, number]
  alpha: number
  fillStyle: string
  translate: [number, number]
  rotate: number
}

/** A 2D context stand-in that records what each piece was drawn with. */
export class RecordingContext {
  globalAlpha = 1
  fillStyle = ''
  scaled: [number, number][] = []
  cleared: [number, number, number, number][] = []
  drawn: DrawnPiece[] = []
  saves = 0
  restores = 0
  private translated: [number, number] = [0, 0]
  private rotated = 0

  scale(x: number, y: number) {
    this.scaled.push([x, y])
  }
  clearRect(x: number, y: number, w: number, h: number) {
    this.cleared.push([x, y, w, h])
  }
  save() {
    this.saves += 1
  }
  restore() {
    this.restores += 1
  }
  translate(x: number, y: number) {
    this.translated = [x, y]
  }
  rotate(angle: number) {
    this.rotated = angle
  }
  fillRect(x: number, y: number, w: number, h: number) {
    this.drawn.push({
      rect: [x, y, w, h],
      alpha: this.globalAlpha,
      fillStyle: this.fillStyle,
      translate: this.translated,
      rotate: this.rotated,
    })
  }
}

interface Viewport {
  width: number
  height: number
  ratio: number
}

function setWindowNumber(
  key: 'innerWidth' | 'innerHeight' | 'devicePixelRatio',
  value: number,
) {
  Object.defineProperty(window, key, {
    value,
    configurable: true,
    writable: true,
  })
}

/**
 * Replaces the canvas context, animation frames, viewport, theme colours and randomness so a
 * burst can be stepped frame by frame.
 */
export function stageConfetti({
  viewport = { width: 1000, height: 500, ratio: 2 },
  colors = {},
  random = 0.75,
  context = new RecordingContext(),
}: {
  viewport?: Viewport
  colors?: Record<string, string>
  random?: number
  context?: RecordingContext | null
} = {}) {
  setWindowNumber('innerWidth', viewport.width)
  setWindowNumber('innerHeight', viewport.height)
  setWindowNumber('devicePixelRatio', viewport.ratio)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D | null,
  )
  vi.spyOn(Math, 'random').mockReturnValue(random)
  vi.stubGlobal('getComputedStyle', () => ({
    getPropertyValue: (role: string) => colors[role] ?? '',
  }))
  const queue: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    queue.push(callback)
    return queue.length
  })
  /** Runs one queued frame; false when none was queued. */
  const step = () => {
    const next = queue.shift()
    if (!next) return false
    next(0)
    return true
  }
  /** Runs frames until none is queued (or `limit` is reached) and counts them. */
  const runAll = (limit = 2000) => {
    let frames = 0
    while (frames < limit && step()) frames += 1
    return frames
  }
  const canvas = () =>
    document.querySelector<HTMLCanvasElement>('canvas.artist-confetti')
  return { context, queue, step, runAll, canvas }
}

export function resetConfettiStage() {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  setWindowNumber('innerWidth', 1024)
  setWindowNumber('innerHeight', 768)
  setWindowNumber('devicePixelRatio', 1)
  document.body.innerHTML = ''
}
