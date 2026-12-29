import { once } from 'node:events'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger, ServiceUnavailableException } from '@nestjs/common'
import { type AuthorizedPlaybackSession, PlaybackPacingError } from './playback-session.service'
import {
  createTrackPlaybackHarness,
  REFERENCE_FRAGMENTS,
  storedRendition,
  TIMESCALE,
  TRACK_ID,
  type TrackPlaybackHarness,
} from './track-playback.service.fixtures'

type DelayOptions = { signal?: AbortSignal }
type DelaySignature = (ms: number, value: undefined, options?: DelayOptions) => Promise<undefined>

const mockDelay = jest.fn<DelaySignature>()

jest.mock('node:timers/promises', () => ({
  setTimeout: (...args: Parameters<DelaySignature>) => mockDelay(...args),
}))

describe('TrackPlaybackService.getRenditionStream delivery', () => {
  const file = { ...storedRendition(192), url: 'tracks/x/cmaf/192.m4a' }
  const session: AuthorizedPlaybackSession = {
    sessionId: 'session-1',
    userId: 'user-1',
    trackId: TRACK_ID,
    degraded: false,
  }
  let harness: TrackPlaybackHarness
  let logError: jest.SpiedFunction<Logger['error']>

  const withTimescale = (fragmentTimescale: number) => ({
    ...file,
    track: { fragmentTimescale, contentKey: null },
  })
  const stream = (rangeHeader?: string) =>
    harness.service.getRenditionStream({ trackId: TRACK_ID, bitrate: 192, rangeHeader, token: 't' })

  beforeEach(() => {
    harness = createTrackPlaybackHarness()
    logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    harness.sessions.authorize.mockResolvedValue(session)
    harness.sessions.charge.mockResolvedValue(undefined)
    harness.prisma.trackFile.findFirst.mockResolvedValue(withTimescale(TIMESCALE) as never)
    harness.storage.getObjectStream.mockImplementation(() =>
      Promise.resolve({
        stream: Readable.from([Buffer.alloc(file.size)]),
        contentType: 'application/octet-stream',
      } as never),
    )
  })

  afterEach(() => {
    jest.restoreAllMocks()
    mockDelay.mockReset()
  })

  it('refuses a rendition whose track has a zero timescale', async () => {
    harness.prisma.trackFile.findFirst.mockResolvedValue(withTimescale(0) as never)

    await expect(stream('bytes=929-60928')).rejects.toThrow(ServiceUnavailableException)
    expect(logError).toHaveBeenCalledWith(expect.stringContaining('invalid 192k CMAF'))
  })

  it('hands a single-fragment range straight from storage, unpaced', async () => {
    const fromStorage = Readable.from([Buffer.alloc(60_000)])
    harness.storage.getObjectStream.mockResolvedValue({
      stream: fromStorage,
      contentType: 'application/octet-stream',
    } as never)
    const [firstFragment] = REFERENCE_FRAGMENTS

    const result = await stream(`bytes=929-${929 + (firstFragment?.[3] ?? 0) - 1}`)

    expect(result.stream).toBe(fromStorage)
  })

  it('waits out a refused charge for the seconds the session asks, cancellably', async () => {
    harness.sessions.charge.mockRejectedValueOnce(new PlaybackPacingError(5))
    mockDelay.mockResolvedValue(undefined)

    const result = await stream(undefined)
    for await (const _chunk of result.stream as AsyncIterable<Buffer>) {
      // drain
    }

    expect(mockDelay).toHaveBeenCalledWith(5000, undefined, {
      signal: expect.any(AbortSignal),
    })
    expect(harness.sessions.charge).toHaveBeenCalledTimes(2)
  })

  it('cuts a held-back wait short when the listener goes away', async () => {
    harness.sessions.charge.mockRejectedValue(new PlaybackPacingError(60))
    let waitSignal: AbortSignal | undefined
    let markWaiting: () => void = () => undefined
    const waiting = new Promise<void>((resolve) => {
      markWaiting = resolve
    })
    mockDelay.mockImplementation((_ms, _value, options) => {
      waitSignal = options?.signal
      markWaiting()
      return new Promise((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
      })
    })

    const readable = (await stream(undefined)).stream as Readable
    readable.resume()
    await waiting
    readable.destroy()
    await once(readable, 'close')

    expect(waitSignal?.aborted).toBe(true)
    expect(harness.sessions.charge).toHaveBeenCalledTimes(1)
  })
})
