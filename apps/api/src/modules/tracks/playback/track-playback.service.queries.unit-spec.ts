import { beforeEach, describe, expect, it } from '@jest/globals'
import {
  createTrackPlaybackHarness,
  storedTrack,
  TRACK_ID,
  type TrackPlaybackHarness,
} from './track-playback.service.fixtures'

/**
 * The fields the service reads from Prisma: a field left out of a select arrives as `undefined`
 * and breaks the manifest or the stream, which a mocked client cannot show.
 */
describe('TrackPlaybackService queries', () => {
  let harness: TrackPlaybackHarness

  beforeEach(() => {
    harness = createTrackPlaybackHarness()
  })

  it('loads the CMAF renditions of a track, clear before encrypted, from low to high bitrate', async () => {
    harness.prisma.track.findFirst.mockResolvedValue(storedTrack() as never)

    await harness.service.getManifest(TRACK_ID)

    expect(harness.prisma.track.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({ id: TRACK_ID }),
      select: {
        fragmentTimescale: true,
        durationTicks: true,
        contentKey: { select: { keyId: true } },
        audioFiles: {
          where: { format: 'cmaf' },
          orderBy: [{ bitrate: 'asc' }, { encrypted: 'asc' }],
          select: {
            bitrate: true,
            encrypted: true,
            codec: true,
            size: true,
            initRangeStart: true,
            initRangeEnd: true,
            fragments: true,
          },
        },
      },
    })
  })

  it('loads a rendition with its byte index, timescale and content key', async () => {
    harness.sessions.authorize.mockResolvedValue({
      sessionId: 'session-1',
      userId: 'user-1',
      trackId: TRACK_ID,
      degraded: false,
    })
    harness.prisma.trackFile.findFirst.mockResolvedValue(null as never)

    await expect(
      harness.service.getRenditionStream({ trackId: TRACK_ID, bitrate: 192, token: 'signed' }),
    ).rejects.toThrow()

    expect(harness.prisma.trackFile.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({ trackId: TRACK_ID, format: 'cmaf', bitrate: 192 }),
      select: {
        url: true,
        bitrate: true,
        codec: true,
        size: true,
        initRangeStart: true,
        initRangeEnd: true,
        fragments: true,
        encrypted: true,
        track: { select: { fragmentTimescale: true, contentKey: { select: { keyId: true } } } },
      },
    })
  })
})
