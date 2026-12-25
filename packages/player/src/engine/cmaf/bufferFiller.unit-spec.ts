import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFillerHarness, emptyManifest, MEDIA_BYTES } from './__tests__/bufferFillerFakes'
import { configureCmafEngine } from './environment'

/** The download loop: what it fetches, appends and trims until the target depth. */
describe('BufferFiller fill loop', () => {
  afterEach(() => {
    configureCmafEngine({ debugByDefault: false })
    vi.restoreAllMocks()
  })

  it('appends the init segment once, then every fragment in order, to the end', async () => {
    const { filler, onEndOfStream, onError, queue, ranges } = createFillerHarness()
    filler.attach(queue.asQueue())

    await filler.fill()

    expect(ranges).toEqual(['0-99', '100-149', '150-199', '200-249'])
    expect(queue.appended).toEqual([100, MEDIA_BYTES, MEDIA_BYTES, MEDIA_BYTES])
    expect(queue.trims).toBe(3)
    expect(onEndOfStream).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()
  })

  it('measures throughput from media fragments only, never from the init segment', async () => {
    const { addSample, filler, queue } = createFillerHarness()
    filler.attach(queue.asQueue())

    await filler.fill()

    expect(addSample).toHaveBeenCalledTimes(3)
    for (const [sample] of addSample.mock.calls) {
      expect(sample.bytes).toBe(MEDIA_BYTES)
    }
  })

  it('stops as soon as the buffer ahead reaches the target exactly', async () => {
    const { filler, onEndOfStream, queue, ranges } = createFillerHarness({
      targetBufferSeconds: 20,
    })
    filler.attach(queue.asQueue())

    await filler.fill()

    expect(ranges).toEqual(['0-99', '100-149', '150-199'])
    expect(onEndOfStream).not.toHaveBeenCalled()
  })

  it('skips a fragment a retained range already covers', async () => {
    const { filler, onEndOfStream, onError, queue, ranges } = createFillerHarness({
      grow: false,
      windows: [[10, 20]],
    })
    filler.attach(queue.asQueue())

    await filler.fill()

    expect(ranges).toEqual(['0-99', '100-149', '200-249'])
    expect(onEndOfStream).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()
  })

  it('runs one loop at a time when fill is called again while filling', async () => {
    const { filler, queue, ranges } = createFillerHarness()
    filler.attach(queue.asQueue())

    const first = filler.fill()
    const second = filler.fill()
    await Promise.all([first, second])

    expect(ranges).toEqual(['0-99', '100-149', '150-199', '200-249'])
  })

  it('does nothing before a queue is attached', async () => {
    const { filler, ranges } = createFillerHarness()

    await filler.fill()

    expect(ranges).toEqual([])
  })

  it('ends quietly when the manifest has no rendition to download', async () => {
    const { filler, onEndOfStream, onError, queue, ranges } = createFillerHarness({
      manifest: emptyManifest,
    })
    filler.attach(queue.asQueue())

    await filler.fill()

    expect(ranges).toEqual([])
    expect(onEndOfStream).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  describe('with tracing on', () => {
    const traceLines = () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
      configureCmafEngine({ debugByDefault: true })
      return () => log.mock.calls.map(([line]) => String(line))
    }

    it('traces every fragment with its label, index and download time', async () => {
      const { filler, onError, queue } = createFillerHarness({ label: 'main' })
      const lines = traceLines()
      vi.spyOn(performance, 'now').mockReturnValue(1_000)
      filler.attach(queue.asQueue())

      await filler.fill()

      expect(onError).not.toHaveBeenCalled()
      expect(lines()).toContainEqual(expect.stringContaining('main #0 @ 64k'))
      expect(lines()).toContainEqual(expect.stringContaining('за 0 мс'))
    })

    it('uses the label set after construction', async () => {
      const { filler, queue } = createFillerHarness({ label: 'prefetch' })
      const lines = traceLines()
      filler.setLabel('main')
      filler.attach(queue.asQueue())

      await filler.fill()

      expect(lines()).toContainEqual(expect.stringContaining('main #0 @ 64k'))
      expect(lines()).not.toContainEqual(expect.stringContaining('prefetch #0'))
    })
  })
})
