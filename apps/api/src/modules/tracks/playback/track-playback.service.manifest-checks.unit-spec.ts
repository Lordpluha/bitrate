import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common'
import {
  createTrackPlaybackHarness,
  DURATION_TICKS,
  HALF_TICKS,
  type StoredTrackRow,
  storedRendition,
  storedTrack,
  TRACK_ID,
  type TrackPlaybackHarness,
} from './track-playback.service.fixtures'

describe('TrackPlaybackService.getManifest checks', () => {
  let harness: TrackPlaybackHarness
  let logError: jest.SpiedFunction<Logger['error']>

  beforeEach(() => {
    harness = createTrackPlaybackHarness()
    logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const manifestOf = (track: StoredTrackRow) => {
    harness.prisma.track.findFirst.mockResolvedValue(track as never)
    return harness.service.getManifest(TRACK_ID)
  }

  it('serves the reference track', async () => {
    const manifest = await manifestOf(storedTrack())

    expect(manifest.renditions.map(({ bitrate }) => bitrate)).toEqual([128, 320])
    expect(logError).not.toHaveBeenCalled()
  })

  it.each<[string, Partial<StoredTrackRow>]>([
    ['no renditions', { audioFiles: [] }],
    ['a fractional timescale', { fragmentTimescale: 48_000.5 }],
    ['a zero timescale', { fragmentTimescale: 0 }],
    ['a negative timescale', { fragmentTimescale: -48_000 }],
    ['a fractional duration', { durationTicks: DURATION_TICKS + 0.5 }],
    ['a zero duration', { durationTicks: 0 }],
    ['a missing duration', { durationTicks: null }],
  ])('reports a track with %s as having no CMAF renditions', async (_case, overrides) => {
    await expect(manifestOf(storedTrack(overrides))).rejects.toThrow(NotFoundException)
  })

  it('refuses the whole manifest when any single rendition is broken', async () => {
    const broken = { ...storedRendition(320), initRangeEnd: -1 }

    await expect(
      manifestOf(storedTrack({ audioFiles: [storedRendition(128), broken] })),
    ).rejects.toThrow(ServiceUnavailableException)
    expect(logError).toHaveBeenCalledWith(expect.stringContaining('invalid persisted CMAF'))
  })

  it.each<[string, [number, number, number, number][]]>([
    ['covers only a prefix of the timeline', [[0, HALF_TICKS, 929, 60_000]]],
    [
      'shares fragment durations but not start times',
      [
        [1, HALF_TICKS, 929, 60_000],
        [HALF_TICKS + 1, HALF_TICKS, 60_929, 60_000],
      ],
    ],
    [
      'shares start times except a later fragment duration',
      [
        [0, HALF_TICKS, 929, 60_000],
        [HALF_TICKS, HALF_TICKS + 1, 60_929, 60_000],
      ],
    ],
  ])('refuses renditions when one %s', async (_case, fragments) => {
    const track = storedTrack({
      audioFiles: [storedRendition(128), storedRendition(320, fragments)],
    })

    await expect(manifestOf(track)).rejects.toThrow(ServiceUnavailableException)
    expect(logError).toHaveBeenCalledWith(expect.stringContaining('inconsistent CMAF'))
  })

  it('refuses a timeline that ends before the stored duration', async () => {
    await expect(manifestOf(storedTrack({ durationTicks: DURATION_TICKS + 1 }))).rejects.toThrow(
      ServiceUnavailableException,
    )
    expect(logError).toHaveBeenCalledWith(expect.stringContaining('inconsistent CMAF'))
  })
})
