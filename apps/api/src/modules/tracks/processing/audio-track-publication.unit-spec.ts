import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type PreparedCmafPackage, StaleAudioJobError } from './audio-artifact.types'
import { publishTrackFiles } from './audio-track-publication'

const rendition = (bitrate: number, encrypted: boolean) => ({
  bitrate,
  encrypted,
  audioKey: `tracks/track-1/generations/g/cmaf/${bitrate}.m4a`,
  temporaryPath: `/tmp/${bitrate}.m4a`,
  size: bitrate * 1_000,
  initRange: [0, 700] as [number, number],
  fragments: [[0, 1, 2, 3]],
})

const cmafPackage: PreparedCmafPackage = {
  timescale: 48_000,
  durationTicks: 96_000,
  renditions: [rendition(128, true), rendition(128, false)],
  contentKey: null,
}

const publish = () =>
  publishTrackFiles({
    prisma: prismaMock,
    trackId: 'track-1',
    sourceFileName: 'track.mp3',
    cmafPackage,
  })

describe('publishTrackFiles', () => {
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (tx: PrismaMock) => Promise<unknown>)(prisma),
    )
    prisma.track.updateMany.mockResolvedValue({ count: 1 } as never)
  })

  it('deletes only this track CMAF rows that the new generation does not have', async () => {
    await publish()

    expect(prisma.trackFile.deleteMany).toHaveBeenCalledWith({
      where: {
        trackId: 'track-1',
        format: 'cmaf',
        NOT: {
          OR: [
            { bitrate: 128, encrypted: true },
            { bitrate: 128, encrypted: false },
          ],
        },
      },
    })
  })

  it('upserts each rendition by its track, format, bitrate and encryption', async () => {
    await publish()

    expect(prisma.trackFile.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          trackId_format_bitrate_encrypted: {
            trackId: 'track-1',
            format: 'cmaf',
            bitrate: 128,
            encrypted: false,
          },
        },
      }),
    )
  })

  it('drops only this track content key for an unencrypted generation', async () => {
    await publish()

    expect(prisma.trackContentKey.deleteMany).toHaveBeenCalledWith({
      where: { trackId: 'track-1' },
    })
  })

  it('marks ready only while the track still points at this source', async () => {
    await publish()

    expect(prisma.track.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'track-1', audioUrl: 'track.mp3' } }),
    )
  })

  it('throws a stale-job error when a newer source replaced this one', async () => {
    prisma.track.updateMany.mockResolvedValue({ count: 0 } as never)

    await expect(publish()).rejects.toBeInstanceOf(StaleAudioJobError)
  })
})
