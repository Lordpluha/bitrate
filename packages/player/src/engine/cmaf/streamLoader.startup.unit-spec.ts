import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  bufferedRanges,
  FakeMediaSource,
  installMediaSourceFakes,
  manifest,
  qualityManifest,
} from './__tests__/mediaSourceFakes'
import type { FetchRangeInput } from './fragmentRequest'
import type { ManifestRendition, TrackManifest } from './manifest'
import { StreamLoader } from './streamLoader'
import { FILL_TICK_MS } from './streamLoaderOptions'

/** Four one-second fragments per rendition, so a partly buffered track still has work left. */
const fourSecondRendition = (bitrate: number): ManifestRendition => ({
  bitrate,
  codec: 'mp4a.40.2',
  fragments: [0, 1, 2, 3].map((second) => [second * 48_000, 48_000, 2 + second * 2, 2]),
  initRange: [0, 1],
  size: 10,
})

const fourSecondManifest: TrackManifest = {
  durationMs: 4_000,
  durationTicks: 192_000,
  renditions: [fourSecondRendition(128), fourSecondRendition(320)],
  timescale: 48_000,
  version: 1,
}

/** An audio element whose buffered windows the test controls. */
const audioWithBuffer = (windows: [number, number][]) => {
  const audio = document.createElement('audio')
  const state = { windows }
  Object.defineProperty(audio, 'buffered', {
    configurable: true,
    get: () => bufferedRanges(state.windows),
  })
  return { audio, state }
}

/** A loader whose two first seconds are already buffered, beyond its one-second target. */
const startSatisfiedLoader = async () => {
  const { audio, state } = audioWithBuffer([[0, 2]])
  const fetchRange = vi.fn(async (_input: FetchRangeInput) => new ArrayBuffer(2))
  const loader = new StreamLoader({
    audio,
    fetchRange,
    initialBitrate: 320,
    manifest: fourSecondManifest,
    targetBufferSeconds: 1,
  })
  await loader.start()
  return { audio, fetchRange, loader, state }
}

describe('StreamLoader startup', () => {
  beforeEach(() => {
    installMediaSourceFakes()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('reports an unsupported manifest instead of attaching MediaSource', async () => {
    vi.spyOn(FakeMediaSource, 'isTypeSupported').mockReturnValue(false)
    const onUnsupported = vi.fn()
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn(),
      manifest,
      onUnsupported,
    })

    await loader.start()

    expect(onUnsupported).toHaveBeenCalledOnce()
    expect(FakeMediaSource.instances).toHaveLength(0)
  })

  it('quietly skips an unsupported manifest when nobody listens for it', async () => {
    vi.spyOn(FakeMediaSource, 'isTypeSupported').mockReturnValue(false)
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn(),
      manifest,
    })

    await expect(loader.start()).resolves.toBeUndefined()
    expect(FakeMediaSource.instances).toHaveLength(0)
  })

  it('does nothing for a manifest without renditions', async () => {
    const fetchRange = vi.fn()
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange,
      manifest: { ...manifest, renditions: [] },
    })

    await expect(loader.start()).resolves.toBeUndefined()
    expect(FakeMediaSource.instances).toHaveLength(0)
    expect(fetchRange).not.toHaveBeenCalled()
  })

  it('exposes the current rendition and the missing throughput estimate', () => {
    const loader = new StreamLoader({
      audio: document.createElement('audio'),
      fetchRange: vi.fn(),
      initialBitrate: 320,
      manifest: qualityManifest,
    })

    expect(loader.bitrate).toBe(320)
    expect(loader.estimatedBps).toBeNull()
  })

  it('downloads nothing while the buffer already exceeds its target', async () => {
    const { fetchRange, loader } = await startSatisfiedLoader()

    expect(fetchRange).not.toHaveBeenCalled()
    loader.destroy()
  })

  it('resumes downloading when the buffer target grows', async () => {
    const { fetchRange, loader } = await startSatisfiedLoader()

    loader.setTargetBuffer(10)

    await vi.waitFor(() => expect(fetchRange).toHaveBeenCalled())
    loader.destroy()
  })

  it('expands the buffer target when promoted to the audible track', async () => {
    const { fetchRange, loader } = await startSatisfiedLoader()

    loader.promoteToActive(10)

    await vi.waitFor(() => expect(fetchRange).toHaveBeenCalled())
    loader.destroy()
  })

  it('drops to the lowest rendition after the element reports a stall', async () => {
    const onBitrateChange = vi.fn()
    const { audio, state } = audioWithBuffer([[0, 2]])
    const fetchRange = vi.fn(async (_input: FetchRangeInput) => new ArrayBuffer(2))
    const loader = new StreamLoader({
      audio,
      fetchRange,
      initialBitrate: 320,
      manifest: fourSecondManifest,
      onBitrateChange,
      targetBufferSeconds: 1,
    })
    await loader.start()

    audio.dispatchEvent(new Event('waiting'))
    state.windows = []
    loader.setTargetBuffer(10)

    await vi.waitFor(() => expect(fetchRange).toHaveBeenCalled())
    expect(onBitrateChange).toHaveBeenCalledWith(128)
    expect(fetchRange.mock.calls[0]?.[0].bitrate).toBe(128)
    loader.destroy()
  })

  it('keeps the rendition when no stall was reported', async () => {
    const { fetchRange, loader, state } = await startSatisfiedLoader()

    state.windows = []
    loader.setTargetBuffer(10)

    await vi.waitFor(() => expect(fetchRange).toHaveBeenCalled())
    expect(fetchRange.mock.calls[0]?.[0].bitrate).toBe(320)
    loader.destroy()
  })

  it('refills on the periodic tick once the playhead drains the buffer', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { fetchRange, loader, state } = await startSatisfiedLoader()

    state.windows = []
    vi.advanceTimersByTime(FILL_TICK_MS)

    await vi.waitFor(() => expect(fetchRange).toHaveBeenCalled())
    loader.destroy()
  })
})
