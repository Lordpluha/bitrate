import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import type { AttachReleaseTrack, PendingReleaseTrack } from '@modules/tracks/ingest'
import { PUBLISH_SOURCE_SELECT } from './orm'
import {
  createPublishingHarness,
  NOW,
  OWNER,
  type PublishingHarness,
  RELEASE,
  releasePublishingHarnessCleanup,
  sourceChecks,
} from './release-publishing.service.fixtures'

const SOURCE = '0199aee0-0000-7000-8000-0000000000c1'
const PUBLISHING_WHERE = { id: RELEASE, deletedAt: null, status: 'PUBLISHING' as const }

type Draft = {
  id: string
  title: string
  duration: number
  isrc: string | null
  sourceTrackId: string | null
  audioKey: string | null
  audioContentType: string | null
  genres: Array<{ genreId: string }>
}

const draft = (overrides: Partial<Draft> = {}): Draft => ({
  id: 'draft-1',
  title: 'One',
  duration: 60,
  isrc: null,
  sourceTrackId: null,
  audioKey: 'm/1.wav',
  audioContentType: 'audio/wav',
  genres: [],
  ...overrides,
})

const source = (trackDrafts: Draft[]) => ({
  ownerArtistId: OWNER,
  cover: null,
  trackDrafts,
  contributors: [],
  tracks: [],
})

describe('ReleasePublishingService materialize', () => {
  let h: PublishingHarness

  beforeEach(() => {
    h = createPublishingHarness()
  })

  afterEach(releasePublishingHarnessCleanup)

  it('starts a premiere due within the clock-skew allowance, then reads only a publishing release', async () => {
    h.prisma.release.findFirst.mockResolvedValue(null)

    await h.service.materialize(RELEASE)

    expect(h.prisma.release.updateMany).toHaveBeenCalledWith({
      where: {
        id: RELEASE,
        deletedAt: null,
        status: 'SCHEDULED',
        scheduledAt: { lte: new Date(NOW.getTime() + 5_000) },
      },
      data: { status: 'PUBLISHING' },
    })
    expect(h.prisma.release.findFirst).toHaveBeenCalledWith({
      where: PUBLISHING_WHERE,
      select: PUBLISH_SOURCE_SELECT,
    })
    expect(h.tracks.createReleaseTrack).not.toHaveBeenCalled()
  })

  it('links an available compilation source at its position instead of creating a track', async () => {
    h.prisma.release.findFirst
      .mockResolvedValueOnce(
        source([draft(), draft({ id: 'draft-2', sourceTrackId: SOURCE, audioKey: null })]) as never,
      )
      .mockResolvedValueOnce(null)
    h.tracks.createReleaseTrack.mockResolvedValue({
      conversion: { trackId: 'new' },
    } as unknown as PendingReleaseTrack)

    await h.service.materialize(RELEASE)

    expect(h.tracks.createReleaseTrack).toHaveBeenCalledTimes(1)
    expect(h.tx.release.updateMany).toHaveBeenCalledWith({
      where: PUBLISHING_WHERE,
      data: { status: 'PUBLISHING' },
    })
    expect(h.tx.$queryRaw).toHaveBeenCalledTimes(1)
    expect(sourceChecks(h.tx)).toEqual([
      expect.objectContaining({ artistId: OWNER, id: { in: [SOURCE] } }),
    ])
    expect(h.tx.releaseTrack.create).toHaveBeenCalledWith({
      data: { releaseId: RELEASE, trackId: SOURCE, position: 2, reused: true, draftId: 'draft-2' },
    })
  })

  it('does not link a compilation source once the release stopped publishing', async () => {
    h.prisma.release.findFirst.mockResolvedValueOnce(
      source([draft({ sourceTrackId: SOURCE })]) as never,
    )
    h.tx.release.updateMany.mockResolvedValue({ count: 0 })

    await expect(h.service.materialize(RELEASE)).rejects.toThrow('is no longer publishing')

    expect(h.tx.track.count).not.toHaveBeenCalled()
    expect(h.tx.releaseTrack.create).not.toHaveBeenCalled()
  })

  it('does not link a compilation source when the release is publishing twice over', async () => {
    h.prisma.release.findFirst.mockResolvedValueOnce(
      source([draft({ sourceTrackId: SOURCE })]) as never,
    )
    h.tx.release.updateMany.mockResolvedValue({ count: 2 })

    await expect(h.service.materialize(RELEASE)).rejects.toThrow('is no longer publishing')
    expect(h.tx.releaseTrack.create).not.toHaveBeenCalled()
  })

  it.each([
    { label: 'no audio file', missing: { audioKey: null } },
    { label: 'no audio type', missing: { audioContentType: null } },
  ])('refuses a recording with $label rather than publishing it silent', async ({ missing }) => {
    h.prisma.release.findFirst.mockResolvedValueOnce(source([draft(missing)]) as never)

    await expect(h.service.materialize(RELEASE)).rejects.toThrow('has a recording without audio')

    expect(h.tracks.createReleaseTrack).not.toHaveBeenCalled()
    expect(h.tracks.startReleaseConversion).not.toHaveBeenCalled()
  })

  it('attaches a new catalogue copy only while the release is still publishing', async () => {
    h.prisma.release.findFirst
      .mockResolvedValueOnce(source([draft()]) as never)
      .mockResolvedValueOnce(null)
    h.tracks.createReleaseTrack.mockImplementation(
      async (_artist, _cover, _recording, attach: AttachReleaseTrack) => {
        await attach(h.tx, 'track-new')
        return { conversion: { trackId: 'track-new' } } as unknown as PendingReleaseTrack
      },
    )

    await h.service.materialize(RELEASE)

    expect(h.tx.release.updateMany).toHaveBeenCalledWith({
      where: PUBLISHING_WHERE,
      data: { status: 'PUBLISHING' },
    })
    expect(h.tx.releaseTrack.create).toHaveBeenCalledWith({
      data: { releaseId: RELEASE, trackId: 'track-new', position: 1, draftId: 'draft-1' },
    })
  })
})
