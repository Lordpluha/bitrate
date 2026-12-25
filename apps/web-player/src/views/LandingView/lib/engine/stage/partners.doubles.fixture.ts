/** Records the mark painting, one line per 2D call with the paint state at that moment. */
export class MarkRecorder {
  fillStyle = ''
  strokeStyle = ''
  lineWidth = 1
  textAlign = ''
  textBaseline = ''
  font = ''
  readonly ops: string[] = []
  fillRect(...a: number[]) {
    this.ops.push(`fillRect(${a.join(',')}) ${this.fillStyle}`)
  }
  beginPath() {
    this.ops.push('beginPath')
  }
  arc(cx: number, cy: number, r: number, from: number, to: number) {
    this.ops.push(`arc(${cx},${cy},${r},${from},${to.toFixed(4)})`)
  }
  stroke() {
    this.ops.push(`stroke ${this.strokeStyle} ${this.lineWidth}`)
  }
  fillText(text: string, x: number, y: number) {
    this.ops.push(
      `fillText(${text},${x},${y}) ${this.fillStyle} ${this.font} ${this.textAlign} ${this.textBaseline}`,
    )
  }
}

/** Every recorder handed out, by the canvas that asked for it. */
export const recorders = new WeakMap<object, MarkRecorder>()

export class FakeResizeObserver {
  static last: FakeResizeObserver | undefined
  readonly observed: Element[] = []
  disconnected = false
  constructor(readonly callback: () => void) {
    FakeResizeObserver.last = this
  }
  observe(el: Element) {
    this.observed.push(el)
  }
  disconnect() {
    this.disconnected = true
  }
}
