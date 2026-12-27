import { afterEach, describe, expect, it, vi } from 'vitest'

import type { TrackManifest } from './manifest'
import { canPlayThroughMse, openAudioSourceBuffer } from './mediaSourceSupport'

const manifestWith = (
  codecs: string[],
  durationTicks = 96_000,
  timescale = 48_000,
): TrackManifest => ({
  durationMs: 2_000,
  durationTicks,
  renditions: codecs.map((codec, index) => ({
    bitrate: 128 * (index + 1),
    codec,
    fragments: [[0, 48_000, 2, 2]],
    initRange: [0, 1],
    size: 4,
  })),
  timescale,
  version: 1,
})

describe('canPlayThroughMse', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is false when the browser has no MediaSource', () => {
    vi.stubGlobal('MediaSource', undefined)

    expect(canPlayThroughMse(manifestWith(['mp4a.40.2']))).toBe(false)
  })

  it('asks the browser about each rendition as an audio/mp4 MIME type', () => {
    const isTypeSupported = vi.fn(() => true)
    vi.stubGlobal('MediaSource', { isTypeSupported })

    expect(canPlayThroughMse(manifestWith(['mp4a.40.2', 'opus']))).toBe(true)
    expect(isTypeSupported).toHaveBeenCalledWith('audio/mp4; codecs="mp4a.40.2"')
    expect(isTypeSupported).toHaveBeenCalledWith('audio/mp4; codecs="opus"')
  })

  it('is false when any rendition codec is unsupported', () => {
    const isTypeSupported = vi.fn((mime: string) => mime.includes('mp4a'))
    vi.stubGlobal('MediaSource', { isTypeSupported })

    expect(canPlayThroughMse(manifestWith(['mp4a.40.2', 'flac']))).toBe(false)
  })
})

describe('openAudioSourceBuffer', () => {
  const fakeMediaSource = () => {
    const sourceBuffer = { mode: 'sequence' } as SourceBuffer
    const addSourceBuffer = vi.fn(() => sourceBuffer)
    const mediaSource = { addSourceBuffer, duration: Number.NaN } as unknown as MediaSource
    return { addSourceBuffer, mediaSource, sourceBuffer }
  }

  it('opens a segments-mode buffer for the codec and declares the duration in seconds', () => {
    const { addSourceBuffer, mediaSource, sourceBuffer } = fakeMediaSource()

    const result = openAudioSourceBuffer({
      codec: 'mp4a.40.2',
      manifest: manifestWith(['mp4a.40.2'], 120_000, 48_000),
      mediaSource,
    })

    expect(result).toBe(sourceBuffer)
    expect(result.mode).toBe('segments')
    expect(addSourceBuffer).toHaveBeenCalledWith('audio/mp4; codecs="mp4a.40.2"')
    expect(mediaSource.duration).toBe(2.5)
  })

  it('leaves the duration unset for a zero-length manifest', () => {
    const { mediaSource } = fakeMediaSource()

    openAudioSourceBuffer({ codec: 'opus', manifest: manifestWith(['opus'], 0), mediaSource })

    expect(mediaSource.duration).toBeNaN()
  })

  it('leaves the duration unset when the timescale makes it infinite', () => {
    const { mediaSource } = fakeMediaSource()

    openAudioSourceBuffer({
      codec: 'opus',
      manifest: manifestWith(['opus'], 96_000, 0),
      mediaSource,
    })

    expect(mediaSource.duration).toBeNaN()
  })
})
