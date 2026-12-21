import { vi } from 'vitest'
import type {
  BitratePlayerPositionStore,
  BitratePlayerSource,
  BitratePlayerStreaming,
  TrackManifest,
} from '../../../contract'
import { SlotPlayer } from '../slotPlayer'

/**
 * Shared scaffolding for the `SlotPlayer` specs: two scripted media elements (jsdom cannot play
 * audio, so the test drives each element's clock, buffer, readiness and play/pause), manifests,
 * an in-memory position store and a `setup` that wires them into a player.
 */
export type MediaTiming = {
  currentTime?: number
  duration?: number
  buffered?: [number, number][]
}

export type ScriptedMedia = HTMLAudioElement & {
  setTiming: (timing: MediaTiming) => void
  setReadyState: (state: number) => void
  setEnded: (ended: boolean) => void
}

export const scriptedMedia = (owner: Document = document): ScriptedMedia => {
  const media = owner.createElement('audio') as ScriptedMedia
  let paused = true
  let ended = false
  let readyState = 4
  let currentTime = 0
  let duration = Number.NaN
  let buffered: [number, number][] = []
  let crossOrigin: string | null = null

  Object.defineProperties(media, {
    paused: { get: () => paused },
    ended: { get: () => ended },
    readyState: { get: () => readyState },
    duration: { get: () => duration },
    crossOrigin: {
      get: () => crossOrigin,
      set: (value: string | null) => {
        crossOrigin = value
      },
    },
    currentTime: {
      get: () => currentTime,
      set: (value: number) => {
        currentTime = value
      },
    },
    buffered: {
      get: () => ({
        end: (index: number) => buffered[index]?.[1] ?? 0,
        length: buffered.length,
        start: (index: number) => buffered[index]?.[0] ?? 0,
      }),
    },
  })
  media.play = vi.fn(async () => {
    /** Like a real element: nothing to play before a source is attached. */
    if (!media.getAttribute('src')) throw new DOMException('no source', 'AbortError')
    if (!paused) return
    paused = false
    media.dispatchEvent(new Event('play'))
  })
  media.pause = vi.fn(() => {
    if (paused) return
    paused = true
    media.dispatchEvent(new Event('pause'))
  })
  media.load = vi.fn()
  media.setTiming = (timing) => {
    currentTime = timing.currentTime ?? currentTime
    duration = timing.duration ?? duration
    buffered = timing.buffered ?? buffered
  }
  media.setReadyState = (state) => {
    readyState = state
  }
  media.setEnded = (value) => {
    ended = value
  }
  return media
}

export const source = (key: string, trackId = key): BitratePlayerSource => ({ key, trackId })

export const emptyManifest: TrackManifest = {
  durationMs: 1_000,
  durationTicks: 48_000,
  renditions: [],
  timescale: 48_000,
  version: 1,
}

/** A manifest with the given ladder, in that order; the byte layout is irrelevant here. */
export const ladderManifest = (bitrates: readonly number[]): TrackManifest => ({
  ...emptyManifest,
  renditions: bitrates.map((bitrate) => ({
    bitrate,
    codec: 'mp4a.40.2',
    fragments: [],
    initRange: [0, 708] as const,
    size: bitrate * 10,
  })),
})

/** The production ladder, lowest first. */
export const cmafManifest = ladderManifest([128, 192, 320])

export const KEY_ID = '0123456789abcdef0123456789abcdef'

/** Every rendition of `manifest` encrypted, except the bitrates listed as clear. */
export const encryptedManifest = (
  manifest: TrackManifest,
  clearBitrates: readonly number[] = [],
): TrackManifest => ({
  ...manifest,
  renditions: manifest.renditions.map((rendition) => ({
    ...rendition,
    encryption: clearBitrates.includes(rendition.bitrate)
      ? null
      : { scheme: 'cbcs' as const, keyId: KEY_ID },
  })),
})

export const renditionUrl = ({ trackId, bitrate }: { trackId: string; bitrate: number }) =>
  `https://api.test/tracks/${trackId}/cmaf/${bitrate}`

/** A position store that remembers what it was given, as `sessionStorage` would. */
export const memoryPositions = () => {
  const saved = new Map<string, number>()
  return {
    remove: vi.fn((key: string) => {
      saved.delete(key)
    }),
    restore: vi.fn((key: string): number | null => saved.get(key) ?? null),
    save: vi.fn((key: string, seconds: number) => {
      saved.set(key, seconds)
    }),
  } satisfies BitratePlayerPositionStore
}

export type Setup = {
  streaming?: Partial<BitratePlayerStreaming>
  /** Leaves the position store out of `streaming` altogether. */
  withoutPositions?: boolean
  owner?: Document
}

export const setup = ({ streaming = {}, withoutPositions = false, owner }: Setup = {}) => {
  const media = [scriptedMedia(owner), scriptedMedia(owner)] as const
  const positions = memoryPositions()
  const handlers = {
    onEnded: vi.fn(),
    onFatalError: vi.fn(),
    onPlayingChange: vi.fn(),
    onStateChange: vi.fn(),
  }
  const fetchRange = vi.fn(async () => new ArrayBuffer(0))
  const player = new SlotPlayer({
    media,
    streaming: {
      fetchRange,
      ...(withoutPositions ? {} : { positions }),
      renditionUrl,
      resolveManifest: vi.fn(async () => cmafManifest),
      ...streaming,
    },
    ...handlers,
  })
  return { fetchRange, handlers, media, player, positions }
}

export type SlotPlayerContext = ReturnType<typeof setup>

/** Lets `resolveManifest` settle and the attach that follows it run (real timers only). */
export const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

/** The last state the player reported through `onStateChange`. */
export const lastState = ({ handlers }: SlotPlayerContext) =>
  handlers.onStateChange.mock.lastCall?.[0]

/** A promise the test resolves or rejects when it chooses. */
export const deferred = <T>() => {
  let resolve: (value: T) => void = () => undefined
  let reject: (reason: unknown) => void = () => undefined
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  return { promise, reject, resolve }
}

/** Puts `media` near its end with enough buffered that the next track may prefetch. */
export const nearEnd = (media: ScriptedMedia, currentTime = 170) => {
  media.setTiming({ buffered: [[160, 200]], currentTime, duration: 200 })
}

/** Puts `media` early in a long track, too far from the end to prefetch. */
export const farFromEnd = (media: ScriptedMedia) => {
  media.setTiming({ buffered: [[0, 20]], currentTime: 10, duration: 200 })
}

export const dispatch = (media: ScriptedMedia, type: string) => {
  media.dispatchEvent(new Event(type))
}
