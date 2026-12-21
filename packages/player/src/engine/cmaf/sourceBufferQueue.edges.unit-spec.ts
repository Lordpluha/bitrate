import { describe, expect, it } from 'vitest'

import { SourceBufferQueue } from './sourceBufferQueue'

type Operation = { type: 'append' | 'remove'; args: number[] }
type Outcome = 'updateend' | 'error'
type AttachedListener = { type: string; listener: EventListenerOrEventListenerObject }

/**
 * SourceBuffer stand-in that records operations and the listeners still attached,
 * so leaked `updateend`/`error`/`abort` listeners are visible. Listeners are tracked per
 * event type: `onDone` serves both `updateend` and `abort`, and each must be removed.
 */
class TrackingSourceBuffer extends EventTarget {
  readonly attached: AttachedListener[] = []
  readonly operations: Operation[] = []
  readonly buffered: TimeRanges
  updating = false
  /** Errors thrown by the next appends, in order. */
  appendErrors: unknown[] = []
  nextOutcome: Outcome = 'updateend'

  constructor(windows: [number, number][] = []) {
    super()
    const getWindow = (index: number) => {
      const window = windows[index]
      if (!window) throw new RangeError(`Missing buffered range ${index}`)
      return window
    }
    this.buffered = {
      end: (index: number) => getWindow(index)[1],
      length: windows.length,
      start: (index: number) => getWindow(index)[0],
    } as TimeRanges
  }

  override addEventListener(type: string, listener: EventListenerOrEventListenerObject | null) {
    if (listener) this.attached.push({ listener, type })
    super.addEventListener(type, listener)
  }

  override removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null) {
    const index = this.attached.findIndex(
      (entry) => entry.type === type && entry.listener === listener,
    )
    if (index !== -1) this.attached.splice(index, 1)
    super.removeEventListener(type, listener)
  }

  private finish() {
    const outcome = this.nextOutcome
    queueMicrotask(() => this.dispatchEvent(new Event(outcome)))
  }

  appendBuffer(bytes: ArrayBuffer) {
    const error = this.appendErrors.shift()
    if (error !== undefined) throw error
    this.operations.push({ args: [bytes.byteLength], type: 'append' })
    this.finish()
  }

  remove(start: number, end: number) {
    this.operations.push({ args: [start, end], type: 'remove' })
    this.finish()
  }
}

const queueFor = (fake: TrackingSourceBuffer) =>
  new SourceBufferQueue({ sourceBuffer: fake as unknown as SourceBuffer })

describe('SourceBufferQueue edge cases', () => {
  it('detaches its listeners once an append completes', async () => {
    const fake = new TrackingSourceBuffer()

    await queueFor(fake).append(new ArrayBuffer(8), 0)

    expect(fake.attached).toEqual([])
  })

  it('detaches its listeners when the SourceBuffer signals an error', async () => {
    const fake = new TrackingSourceBuffer()
    fake.nextOutcome = 'error'

    await expect(queueFor(fake).append(new ArrayBuffer(8), 0)).rejects.toThrow(
      'SourceBuffer signalled an error',
    )
    expect(fake.attached).toEqual([])
  })

  it('rethrows a non-quota append failure without retrying', async () => {
    const fake = new TrackingSourceBuffer([[0, 120]])
    fake.appendErrors = [new Error('decode failed')]

    await expect(queueFor(fake).append(new ArrayBuffer(8), 100)).rejects.toThrow('decode failed')
    expect(fake.operations).toEqual([])
  })

  it('rethrows a DOMException that is not a quota error without retrying', async () => {
    const fake = new TrackingSourceBuffer([[0, 120]])
    fake.appendErrors = [new DOMException('bad state', 'InvalidStateError')]

    await expect(queueFor(fake).append(new ArrayBuffer(8), 100)).rejects.toThrow('bad state')
    expect(fake.operations).toEqual([])
  })

  it('does nothing when trimming an empty buffer', async () => {
    const fake = new TrackingSourceBuffer()

    await queueFor(fake).trim(100)

    expect(fake.operations).toEqual([])
  })

  it('does not trim when the buffer starts exactly at the trim point', async () => {
    const fake = new TrackingSourceBuffer([[70, 200]])

    await queueFor(fake).trim(100)

    expect(fake.operations).toEqual([])
  })

  it('evicts forward when the back buffer already starts at the trim point', async () => {
    const fake = new TrackingSourceBuffer([[70, 200]])
    fake.appendErrors = [new DOMException('full', 'QuotaExceededError')]

    await queueFor(fake).append(new ArrayBuffer(8), 100)

    expect(fake.operations).toEqual([
      { args: [105, 200], type: 'remove' },
      { args: [8], type: 'append' },
    ])
  })

  it('keeps the forward buffer when it ends exactly at the safety window', async () => {
    const fake = new TrackingSourceBuffer([[0, 10]])
    fake.appendErrors = [new DOMException('full', 'QuotaExceededError')]

    await queueFor(fake).append(new ArrayBuffer(8), 5)

    expect(fake.operations).toEqual([{ args: [8], type: 'append' }])
  })
})
