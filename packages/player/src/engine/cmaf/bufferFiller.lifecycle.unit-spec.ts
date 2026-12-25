import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFillerHarness, flush } from './__tests__/bufferFillerFakes'

const statusError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status })

/** Retargeting, teardown and failure reporting of the download loop. */
describe('BufferFiller lifecycle', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('setTargetBuffer', () => {
    it('downloads further when the target grows', async () => {
      const { filler, queue, ranges } = createFillerHarness({ targetBufferSeconds: 10 })
      filler.attach(queue.asQueue())
      await filler.fill()
      expect(ranges).toEqual(['0-99', '100-149'])

      filler.setTargetBuffer(30)
      await flush()

      expect(ranges).toEqual(['0-99', '100-149', '150-199', '200-249'])
    })

    it('does not start a download when the target is unchanged', async () => {
      const { filler, queue, ranges } = createFillerHarness({ targetBufferSeconds: 10 })
      filler.attach(queue.asQueue())

      filler.setTargetBuffer(10)
      await flush()

      expect(ranges).toEqual([])
    })

    it('ignores a non-positive target and keeps the previous one', async () => {
      const { filler, queue, ranges } = createFillerHarness({ targetBufferSeconds: 10 })
      filler.attach(queue.asQueue())

      filler.setTargetBuffer(0)
      await flush()
      expect(ranges).toEqual([])

      await filler.fill()
      expect(ranges).toEqual(['0-99', '100-149'])
    })
  })

  describe('stop', () => {
    it('aborts the request in flight and appends nothing more', async () => {
      const harness = createFillerHarness()
      const { fetchHooks, filler, onEndOfStream, onError, queue, signals } = harness
      fetchHooks.set('100-149', () => filler.stop())
      filler.attach(queue.asQueue())

      await filler.fill()

      expect(signals[1]?.aborted).toBe(true)
      expect(queue.appended).toEqual([100])
      expect(onEndOfStream).not.toHaveBeenCalled()
      expect(onError).not.toHaveBeenCalled()
    })

    it('stays stopped when a queue is attached again', async () => {
      const { filler, queue, ranges } = createFillerHarness()
      filler.attach(queue.asQueue())
      filler.stop()
      filler.attach(queue.asQueue())

      await filler.fill()

      expect(ranges).toEqual([])
    })

    it('leaves requests that already finished untouched', async () => {
      const { filler, queue, signals } = createFillerHarness()
      filler.attach(queue.asQueue())
      await filler.fill()

      filler.stop()

      expect(signals).toHaveLength(4)
      expect(signals.some((signal) => signal.aborted)).toBe(false)
    })
  })

  describe('errors', () => {
    it('reports a failed download through onError', async () => {
      const { fetchRange, filler, onError, queue } = createFillerHarness()
      fetchRange.mockImplementationOnce(() => Promise.reject(statusError(404)))
      filler.attach(queue.asQueue())

      await filler.fill()

      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'HTTP 404' }))
    })

    it('swallows a failure when no onError handler is given', async () => {
      const { fetchRange, filler, queue } = createFillerHarness({ withOnError: false })
      fetchRange.mockImplementationOnce(() => Promise.reject(statusError(404)))
      filler.attach(queue.asQueue())

      await expect(filler.fill()).resolves.toBeUndefined()
    })

    it('does not report a failure of a loop a seek already replaced', async () => {
      const { filler, onError, queue, ranges } = createFillerHarness()
      let seeking: Promise<void> = Promise.resolve()
      queue.onMediaAppend = () => {
        seeking = filler.seekTo(25)
        return Promise.reject(new Error('append aborted'))
      }
      filler.attach(queue.asQueue())

      await filler.fill()
      await seeking

      expect(onError).not.toHaveBeenCalled()
      expect(ranges).toEqual(['0-99', '100-149', '200-249'])
    })
  })
})
