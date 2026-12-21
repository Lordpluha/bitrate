import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeMediaSource, installMediaSourceFakes, manifest } from './__tests__/mediaSourceFakes'
import type { FetchRangeInput } from './fragmentRequest'
import { StreamLoader } from './streamLoader'
import { FILL_TICK_MS } from './streamLoaderOptions'

/** The part of a key session the loader is responsible for closing. */
type ClosableSession = Pick<MediaKeySession, 'close'>

const fakeKeySession = () => {
  const session: ClosableSession = { close: vi.fn(async () => undefined) }
  /** The loader only ever closes the session, so the remaining members are never read. */
  const prepareKeys = vi.fn(async () => session as MediaKeySession)
  return { prepareKeys, session }
}

describe('StreamLoader teardown', () => {
  beforeEach(() => {
    installMediaSourceFakes()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('closes the key session it opened when destroyed', async () => {
    const { prepareKeys, session } = fakeKeySession()
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn().mockResolvedValue(new ArrayBuffer(2)),
      manifest,
      prepareKeys,
    })

    await loader.start()
    loader.destroy()

    expect(session.close).toHaveBeenCalledOnce()
  })

  it('closes a key session that arrives after teardown and stays idle', async () => {
    const { prepareKeys, session } = fakeKeySession()
    const fetchRange = vi.fn()
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange,
      manifest,
      prepareKeys,
    })

    const started = loader.start()
    loader.destroy()
    await started

    expect(session.close).toHaveBeenCalledOnce()
    expect(fetchRange).not.toHaveBeenCalled()
  })

  it('discards a fragment that lands after teardown', async () => {
    let deliverFragment: (bytes: ArrayBuffer) => void = () => undefined
    const fetchRange = vi.fn(({ range }: FetchRangeInput) => {
      if (range[0] === 0) return Promise.resolve(new ArrayBuffer(2))
      return new Promise<ArrayBuffer>((resolve) => {
        deliverFragment = resolve
      })
    })
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange,
      manifest,
    })

    const started = loader.start()
    await vi.waitFor(() => expect(fetchRange).toHaveBeenCalledTimes(2))
    loader.destroy()
    deliverFragment(new ArrayBuffer(2))
    await started

    expect(FakeMediaSource.instances[0]?.sourceBuffer.appended).toEqual([2])
  })

  it('stops the periodic fill tick', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn().mockResolvedValue(new ArrayBuffer(2)),
      manifest,
    })

    await loader.start()
    expect(vi.getTimerCount()).toBe(1)
    loader.destroy()

    expect(vi.getTimerCount()).toBe(0)
  })

  it('removes every listener it added to the audio element', async () => {
    const audio = document.createElement('audio')
    const added = vi.spyOn(audio, 'addEventListener')
    const removed = vi.spyOn(audio, 'removeEventListener')
    const loader = new StreamLoader({
      audio,
      fetchRange: vi.fn().mockResolvedValue(new ArrayBuffer(2)),
      manifest,
    })

    await loader.start()
    loader.destroy()

    const addedPairs = added.mock.calls.map(([type, listener]) => [type, listener])
    const removedPairs = removed.mock.calls.map(([type, listener]) => [type, listener])
    expect(addedPairs.map(([type]) => type)).toEqual(['waiting', 'seeking'])
    expect(removedPairs).toEqual(expect.arrayContaining(addedPairs))
  })

  it('revokes the object URL it created', async () => {
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn().mockResolvedValue(new ArrayBuffer(2)),
      manifest,
    })

    await loader.start()
    loader.destroy()

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:stream-loader-test')
  })

  it('revokes nothing when it never attached a MediaSource', () => {
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn(),
      manifest,
    })

    loader.destroy()

    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
  })

  it('ends the stream only once even when later ticks reach the end again', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const endOfStream = vi.spyOn(FakeMediaSource.prototype, 'endOfStream')
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn().mockResolvedValue(new ArrayBuffer(2)),
      manifest,
    })

    await loader.start()
    expect(endOfStream).toHaveBeenCalledOnce()

    vi.advanceTimersByTime(FILL_TICK_MS * 2)
    await Promise.resolve()

    expect(endOfStream).toHaveBeenCalledOnce()
    loader.destroy()
  })
})
