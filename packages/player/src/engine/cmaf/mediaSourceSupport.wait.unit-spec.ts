import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { waitForMediaSourceOpen } from './mediaSourceSupport'

type SettleState = 'pending' | 'resolved' | 'rejected'

/** An EventTarget that remembers which listeners are still attached, to catch leaks. */
class ListenerTrackingTarget extends EventTarget {
  readonly attached = new Set<EventListenerOrEventListenerObject>()

  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: AddEventListenerOptions | boolean,
  ) {
    if (listener) this.attached.add(listener)
    super.addEventListener(type, listener, options)
  }

  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: EventListenerOptions | boolean,
  ) {
    if (listener) this.attached.delete(listener)
    super.removeEventListener(type, listener, options)
  }
}

class FakeMediaSource extends ListenerTrackingTarget {
  readyState: ReadyState = 'closed'
}

class FakeSignal extends ListenerTrackingTarget {
  aborted = false
}

const asMediaSource = (fake: FakeMediaSource) => fake as unknown as MediaSource
const asSignal = (fake: FakeSignal) => fake as unknown as AbortSignal

/** Reports whether the promise has settled once pending microtasks have run. */
const stateOf = async (promise: Promise<void>): Promise<SettleState> => {
  let state: SettleState = 'pending'
  promise.then(
    () => {
      state = 'resolved'
    },
    () => {
      state = 'rejected'
    },
  )
  await Promise.resolve()
  await Promise.resolve()
  return state
}

describe('waitForMediaSourceOpen', () => {
  let mediaSource: FakeMediaSource
  let signal: FakeSignal

  beforeEach(() => {
    vi.useFakeTimers()
    mediaSource = new FakeMediaSource()
    signal = new FakeSignal()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const wait = () => waitForMediaSourceOpen(asMediaSource(mediaSource), asSignal(signal), 1_000)

  const expectNothingLeft = () => {
    expect(mediaSource.attached.size).toBe(0)
    expect(signal.attached.size).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  }

  it('resolves at once for an already aborted signal without waiting', async () => {
    signal.aborted = true

    expect(await stateOf(wait())).toBe('resolved')
    expectNothingLeft()
  })

  it('resolves at once when the MediaSource is already open', async () => {
    mediaSource.readyState = 'open'

    expect(await stateOf(wait())).toBe('resolved')
    expectNothingLeft()
  })

  it('stays pending until the MediaSource opens', async () => {
    const promise = wait()
    expect(await stateOf(promise)).toBe('pending')

    mediaSource.dispatchEvent(new Event('sourceopen'))

    expect(await stateOf(promise)).toBe('resolved')
    expectNothingLeft()
  })

  it('rejects when the MediaSource closes before it opens', async () => {
    const promise = wait()

    mediaSource.dispatchEvent(new Event('sourceclose'))

    await expect(promise).rejects.toThrow('MediaSource closed before it opened')
    expectNothingLeft()
  })

  it('resolves rather than rejects when the wait is aborted', async () => {
    const promise = wait()

    signal.dispatchEvent(new Event('abort'))

    expect(await stateOf(promise)).toBe('resolved')
    expectNothingLeft()
  })

  it('rejects after the timeout and detaches its listeners', async () => {
    const promise = wait()
    vi.advanceTimersByTime(999)
    expect(await stateOf(promise)).toBe('pending')

    vi.advanceTimersByTime(1)

    await expect(promise).rejects.toThrow('Timed out while opening MediaSource')
    expectNothingLeft()
  })
})
