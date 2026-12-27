import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { untypedSpy } from '@test/mocks'
import {
  createPublishingHarness,
  NOW,
  OWNER,
  type PublishingHarness,
  RELEASE,
  releasePublishingHarnessCleanup,
  sourceChecks,
} from './release-publishing.service.fixtures'

const PUBLISHING_WHERE = { id: RELEASE, deletedAt: null, status: 'PUBLISHING' as const }

/** A release whose first recording reuses a compilation source and the second is its own. */
const readyRelease = {
  ownerArtistId: OWNER,
  title: 'Night Signal',
  type: 'EP',
  cover: null,
  _count: { trackDrafts: 2 },
  tracks: [
    { trackId: 'shared', reused: true, track: { processingStatus: 'READY' } },
    { trackId: 'native', reused: false, track: { processingStatus: 'READY' } },
  ],
}

describe('ReleasePublishingService completion', () => {
  let h: PublishingHarness

  beforeEach(() => {
    h = createPublishingHarness()
    h.prisma.releaseTrack.findMany.mockResolvedValue([{ releaseId: RELEASE }] as never)
    h.prisma.release.findFirst.mockResolvedValue(readyRelease as never)
    h.tracks.publishReleaseTracks.mockResolvedValue(1)
    h.tx.trackGenre.findMany.mockResolvedValue([{ genreId: 'genre-house' }] as never)
    h.albums.createForRelease.mockResolvedValue('album-1')
  })

  afterEach(releasePublishingHarnessCleanup)

  it('looks up only the publishing releases that hold the settled track', async () => {
    await h.service.trackSettled('native')

    expect(h.prisma.releaseTrack.findMany).toHaveBeenCalledWith({
      where: { trackId: 'native', release: { status: 'PUBLISHING', deletedAt: null } },
      select: { releaseId: true },
    })
  })

  it('reads the publishing release with its live recording count and tracks in running order', async () => {
    await h.service.trackSettled('native')

    expect(h.prisma.release.findFirst).toHaveBeenCalledWith({
      where: PUBLISHING_WHERE,
      select: {
        ownerArtistId: true,
        title: true,
        type: true,
        cover: true,
        _count: { select: { trackDrafts: { where: { deletedAt: null } } } },
        tracks: {
          orderBy: { position: 'asc' },
          select: { trackId: true, reused: true, track: { select: { processingStatus: true } } },
        },
      },
    })
  })

  it('publishes only its own recordings and re-checks the reused sources are still available', async () => {
    await h.service.trackSettled('native')

    expect(untypedSpy(h.tracks.publishReleaseTracks)).toHaveBeenCalledWith(h.tx, ['native'], NOW)
    expect(sourceChecks(h.tx)).toEqual([
      expect.objectContaining({ artistId: OWNER, id: { in: ['shared'] } }),
    ])
    expect(untypedSpy(h.albums.createForRelease)).toHaveBeenCalledWith(
      h.tx,
      expect.objectContaining({ trackIds: ['shared', 'native'], genreIds: ['genre-house'] }),
    )
  })

  it('lists the album under the distinct genres of all its tracks', async () => {
    await h.service.trackSettled('native')

    expect(h.tx.trackGenre.findMany).toHaveBeenCalledWith({
      where: { trackId: { in: ['shared', 'native'] } },
      select: { genreId: true },
      distinct: ['genreId'],
      orderBy: { genreId: 'asc' },
    })
  })

  it('publishes a release made only of reused sources without republishing them', async () => {
    h.prisma.release.findFirst.mockResolvedValue({
      ...readyRelease,
      _count: { trackDrafts: 1 },
      tracks: [readyRelease.tracks[0]],
    } as never)

    await h.service.trackSettled('shared')

    expect(h.tracks.publishReleaseTracks).not.toHaveBeenCalled()
    expect(h.tx.release.update).toHaveBeenCalledWith({
      where: { id: RELEASE },
      data: { albumId: 'album-1' },
    })
  })

  it('keeps the release live when the follower notification cannot be queued', async () => {
    h.notifications.releasePublished.mockRejectedValue(new Error('Redis unavailable'))

    await expect(h.service.trackSettled('native')).resolves.toBeUndefined()

    expect(h.tracks.invalidateCatalogueCaches).toHaveBeenCalled()
    expect(h.albums.invalidateCatalogueCaches).toHaveBeenCalled()
    expect(h.warn).toHaveBeenCalledWith(expect.stringContaining(RELEASE))
    expect(h.warn).toHaveBeenCalledWith(expect.stringContaining('Redis unavailable'))
  })
})
