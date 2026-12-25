import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFillerHarness, emptyManifest, MEDIA_BYTES } from './__tests__/bufferFillerFakes'

/**
 * A seek mid-download: the interrupted loop must never write stale bytes or move
 * the cursor the seek just set. Hooks fire the seek inside each awaited step.
 */
describe('BufferFiller seekTo', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resolves without a queue attached', async () => {
    const { filler, ranges } = createFillerHarness()

    await expect(filler.seekTo(5)).resolves.toBeUndefined()
    expect(ranges).toEqual([])
  })

  it('resolves when the manifest has no rendition', async () => {
    const { filler, queue } = createFillerHarness({ manifest: emptyManifest })
    filler.attach(queue.asQueue())

    await expect(filler.seekTo(5)).resolves.toBeUndefined()
  })

  it('drops an init segment that arrives after the seek and fetches it again', async () => {
    const { fetchRange, filler, onEndOfStream, queue, ranges } = createFillerHarness()
    /** The init fetch starts inside `fill()` itself, so it is held until `fill()` returns. */
    let release: (bytes: ArrayBuffer) => void = () => undefined
    fetchRange.mockImplementationOnce(({ range }) => {
      ranges.push(`${range[0]}-${range[1]}`)
      return new Promise<ArrayBuffer>((resolve) => {
        release = resolve
      })
    })
    filler.attach(queue.asQueue())

    const filling = filler.fill()
    release(new ArrayBuffer(100))
    const seeking = filler.seekTo(25)
    await filling
    await seeking

    expect(ranges).toEqual(['0-99', '0-99', '200-249'])
    expect(queue.appended).toEqual([100, MEDIA_BYTES])
    expect(onEndOfStream).toHaveBeenCalledTimes(1)
  })

  it('drops a fragment that arrives after the seek', async () => {
    const { fetchHooks, filler, queue, ranges } = createFillerHarness()
    let seeking: Promise<void> = Promise.resolve()
    fetchHooks.set('100-149', () => {
      seeking = filler.seekTo(25)
    })
    filler.attach(queue.asQueue())

    await filler.fill()
    await seeking

    expect(ranges).toEqual(['0-99', '100-149', '200-249'])
    expect(queue.appended).toEqual([100, MEDIA_BYTES])
  })

  it('does not trim for a fragment whose append the seek interrupted', async () => {
    const { filler, queue, ranges } = createFillerHarness()
    let seeking: Promise<void> = Promise.resolve()
    queue.onMediaAppend = () => {
      seeking = filler.seekTo(25)
    }
    filler.attach(queue.asQueue())

    await filler.fill()
    await seeking

    expect(ranges).toEqual(['0-99', '100-149', '200-249'])
    expect(queue.trims).toBe(1)
  })

  it('keeps the cursor the seek set when it lands during a trim', async () => {
    const { filler, onEndOfStream, queue, ranges } = createFillerHarness()
    let seeking: Promise<void> = Promise.resolve()
    queue.onTrim = () => {
      seeking = filler.seekTo(25)
    }
    filler.attach(queue.asQueue())

    await filler.fill()
    await seeking

    expect(ranges).toEqual(['0-99', '100-149', '200-249'])
    expect(onEndOfStream).toHaveBeenCalledTimes(1)
  })
})
