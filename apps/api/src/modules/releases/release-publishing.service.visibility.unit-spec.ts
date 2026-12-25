import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { untypedSpy } from '@test/mocks'
import { RELEASE_ERRORS } from './errors'
import {
  createPublishingHarness,
  NOW,
  OWNER,
  type PublishingHarness,
  RELEASE,
  releasePublishingHarnessCleanup,
  SUMMARY,
  sourceChecks,
  VERSION,
} from './release-publishing.service.fixtures'

/** A live release with one reused compilation source and one recording of its own. */
const liveRelease = (albumId: string | null = 'album-1') => ({
  ownerArtistId: OWNER,
  albumId,
  tracks: [
    { trackId: 'shared', reused: true },
    { trackId: 'native', reused: false },
  ],
})

describe('ReleasePublishingService visibility', () => {
  let h: PublishingHarness

  beforeEach(() => {
    h = createPublishingHarness()
    h.tx.release.updateManyAndReturn.mockResolvedValue([SUMMARY] as never)
    h.tx.release.findUniqueOrThrow.mockResolvedValue(liveRelease() as never)
    h.tracks.publishReleaseTracks.mockResolvedValue(1)
  })

  afterEach(releasePublishingHarnessCleanup)

  it('reads the release’s owner, album and tracks before changing what listeners see', async () => {
    await h.service.unpublish(OWNER, RELEASE, VERSION)

    expect(h.tx.release.findUniqueOrThrow).toHaveBeenCalledWith({
      where: { id: RELEASE },
      select: {
        ownerArtistId: true,
        albumId: true,
        tracks: { select: { trackId: true, reused: true } },
      },
    })
  })

  it('hides every track when the artist unpublishes but blocks none of them', async () => {
    await h.service.unpublish(OWNER, RELEASE, VERSION)

    expect(untypedSpy(h.tracks.hideReleaseTracks)).toHaveBeenCalledWith(h.tx, ['shared', 'native'])
    expect(h.tracks.blockReleaseTracks).not.toHaveBeenCalled()
  })

  it('blocks only the release’s own recordings when Bitrate takes it down', async () => {
    await h.service.takeDown(RELEASE)

    expect(untypedSpy(h.tracks.blockReleaseTracks)).toHaveBeenCalledWith(h.tx, ['native'])
    expect(untypedSpy(h.tracks.hideReleaseTracks)).toHaveBeenCalledWith(h.tx, ['shared', 'native'])
  })

  it('refuses to take down a release that is not live', async () => {
    h.tx.release.updateManyAndReturn.mockResolvedValue([])

    const attempt = h.service.takeDown(RELEASE)

    await expect(attempt).rejects.toBeInstanceOf(ConflictException)
    await expect(attempt).rejects.toThrow(RELEASE_ERRORS.CHANGED_OR_NOT_LIVE)
    expect(h.tracks.hideReleaseTracks).not.toHaveBeenCalled()
    expect(h.tracks.invalidateCatalogueCaches).not.toHaveBeenCalled()
  })

  it('restores reused sources and republishes own recordings, accepting hidden sources', async () => {
    await h.service.republish(OWNER, RELEASE, VERSION)

    expect(untypedSpy(h.tracks.restoreSharedReleaseTracks)).toHaveBeenCalledWith(
      h.tx,
      ['shared'],
      NOW,
    )
    expect(untypedSpy(h.tracks.publishReleaseTracks)).toHaveBeenCalledWith(h.tx, ['native'], NOW)
    const [check] = sourceChecks(h.tx)
    expect(check).toEqual(expect.objectContaining({ artistId: OWNER, id: { in: ['shared'] } }))
    // The source is hidden along with this release, so its visibility is not required.
    expect(check).not.toHaveProperty('publishedAt')
  })

  it('republishes a release of reused sources only without publishing anything new', async () => {
    h.tx.release.findUniqueOrThrow.mockResolvedValue({
      ...liveRelease(),
      tracks: [{ trackId: 'shared', reused: true }],
    } as never)

    await h.service.republish(OWNER, RELEASE, VERSION)

    expect(h.tracks.publishReleaseTracks).not.toHaveBeenCalled()
  })

  it('refuses to republish when an own recording can no longer be published', async () => {
    h.tracks.publishReleaseTracks.mockResolvedValue(0)

    await expect(h.service.republish(OWNER, RELEASE, VERSION)).rejects.toThrow(
      RELEASE_ERRORS.COMPILATION_SOURCE_UNAVAILABLE,
    )
    expect(h.albums.setReleaseAlbumVisibility).not.toHaveBeenCalled()
  })

  it('leaves the album alone when the release never got one', async () => {
    h.tx.release.findUniqueOrThrow.mockResolvedValue(liveRelease(null) as never)

    await h.service.unpublish(OWNER, RELEASE, VERSION)

    expect(h.albums.setReleaseAlbumVisibility).not.toHaveBeenCalled()
  })

  describe('when the claim misses', () => {
    beforeEach(() => {
      h.tx.release.updateManyAndReturn.mockResolvedValue([])
    })

    it('answers 404 for a release the artist cannot see', async () => {
      h.tx.release.findFirst.mockResolvedValue(null)

      const attempt = h.service.unpublish(OWNER, RELEASE, VERSION)

      await expect(attempt).rejects.toBeInstanceOf(NotFoundException)
      expect(h.tx.release.findFirst).toHaveBeenCalledWith({
        where: { id: RELEASE, ownerArtistId: OWNER, deletedAt: null },
        select: { id: true },
      })
    })

    it('answers the transition’s conflict for the artist’s own release', async () => {
      h.tx.release.findFirst.mockResolvedValue({ id: RELEASE } as never)

      const attempt = h.service.unpublish(OWNER, RELEASE, VERSION)

      await expect(attempt).rejects.toBeInstanceOf(ConflictException)
      await expect(attempt).rejects.toThrow(RELEASE_ERRORS.CHANGED_OR_NOT_LIVE)
      expect(h.tx.release.findUniqueOrThrow).not.toHaveBeenCalled()
    })
  })
})
