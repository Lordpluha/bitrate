import { vi } from 'vitest'
import { BitrateSelector } from '../bitrateSelector'
import { BufferFiller } from '../bufferFiller'
import { configureCmafEngine } from '../environment'
import type { FetchRangeInput } from '../fragmentRequest'
import type { TrackManifest } from '../manifest'
import type { SourceBufferQueue } from '../sourceBufferQueue'

/** Byte length of every media fragment; the init segment is 100 bytes. */
export const MEDIA_BYTES = 50

/** Two rungs of three 10-second fragments; init at 0–99, media at 100–249. */
export const fillerManifest: TrackManifest = {
  durationMs: 30_000,
  durationTicks: 30,
  renditions: [64, 128].map((bitrate) => ({
    bitrate,
    codec: 'mp4a.40.2',
    fragments: [
      [0, 10, 100, MEDIA_BYTES],
      [10, 10, 150, MEDIA_BYTES],
      [20, 10, 200, MEDIA_BYTES],
    ],
    initRange: [0, 99],
    size: 250,
  })),
  timescale: 1,
  version: 1,
}

export const emptyManifest: TrackManifest = { ...fillerManifest, renditions: [] }

type Window = [number, number]

/** The slice of `HTMLAudioElement` the filler reads, with editable buffered windows. */
export type FakeAudio = {
  currentTime: number
  windows: Window[]
  readonly buffered: TimeRanges
}

const toRanges = (windows: Window[]): TimeRanges =>
  ({
    end: (index: number) => windows[index]?.[1] ?? 0,
    length: windows.length,
    start: (index: number) => windows[index]?.[0] ?? 0,
  }) as TimeRanges

/** Records what the filler appends; one-shot hooks let a test act mid-operation. */
export class FakeQueue {
  readonly appended: number[] = []
  trims = 0
  /** Runs inside the next media append; a rejection fails that append. */
  onMediaAppend: (() => Promise<void> | void) | null = null
  /** Runs inside the next trim. */
  onTrim: (() => void) | null = null

  constructor(private readonly onMediaAppended: () => void) {}

  async append(bytes: ArrayBuffer): Promise<void> {
    this.appended.push(bytes.byteLength)
    if (bytes.byteLength !== MEDIA_BYTES) return

    const hook = this.onMediaAppend
    this.onMediaAppend = null
    await hook?.()
    this.onMediaAppended()
  }

  async trim(): Promise<void> {
    this.trims += 1
    const hook = this.onTrim
    this.onTrim = null
    hook?.()
  }

  abort(): void {}

  asQueue(): SourceBufferQueue {
    return this as unknown as SourceBufferQueue
  }
}

export type FillerHarnessInput = {
  manifest?: TrackManifest
  targetBufferSeconds?: number
  /** Buffered windows the audio starts with. */
  windows?: Window[]
  /** Whether each appended media fragment extends the buffer by 10 s from zero. */
  grow?: boolean
  /** Whether the filler gets an `onError` handler. */
  withOnError?: boolean
  label?: string
}

/** Lets the fill loop drain: every fake operation resolves on the microtask queue. */
export const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** Builds a filler over fakes whose requests resolve at once unless a hook intervenes. */
export const createFillerHarness = ({
  manifest = fillerManifest,
  targetBufferSeconds = 100,
  windows = [],
  grow = true,
  withOnError = true,
  label = 'main',
}: FillerHarnessInput = {}) => {
  configureCmafEngine({ debugByDefault: false, storage: null })

  const audio: FakeAudio = {
    currentTime: 0,
    windows,
    get buffered() {
      return toRanges(audio.windows)
    },
  }
  const queue = new FakeQueue(() => {
    if (!grow) return
    const end = audio.windows[0]?.[1] ?? 0
    audio.windows = [[0, end + 10]]
  })

  const ranges: string[] = []
  const signals: AbortSignal[] = []
  /** One-shot callbacks keyed by `start-end`, run while that range is being fetched. */
  const fetchHooks = new Map<string, () => void>()

  const fetchRange = vi.fn(({ range, signal }: FetchRangeInput): Promise<ArrayBuffer> => {
    const key = `${range[0]}-${range[1]}`
    ranges.push(key)
    signals.push(signal)
    if (ranges.length > 20) return Promise.reject(new Error('runaway fill loop'))

    const hook = fetchHooks.get(key)
    fetchHooks.delete(key)
    hook?.()
    return Promise.resolve(new ArrayBuffer(range[1] - range[0] + 1))
  })

  const selector = new BitrateSelector({ manifest, maxBitrate: null })
  const addSample = vi.spyOn(selector, 'addSample').mockImplementation(() => undefined)
  const onEndOfStream = vi.fn()
  const onError = vi.fn()

  const filler = new BufferFiller({
    audio: audio as unknown as HTMLAudioElement,
    fetchRange,
    label,
    manifest,
    onEndOfStream,
    onError: withOnError ? onError : undefined,
    retry: { baseDelayMs: 0, maxAttempts: 1, timeoutMs: 1_000 },
    selector,
    targetBufferSeconds,
  })

  return {
    addSample,
    audio,
    fetchHooks,
    fetchRange,
    filler,
    onEndOfStream,
    onError,
    queue,
    ranges,
    selector,
    signals,
  }
}
