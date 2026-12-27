import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import {
  createReviewHarness,
  live,
  PENDING_COVER,
  pending,
  type ReviewHarness,
} from './release-change-review.service.fixtures'

describe('ReleaseChangeReviewService.decide outcomes', () => {
  let h: ReviewHarness

  beforeEach(() => {
    h = createReviewHarness()
  })

  it('stores no reason on an approval', async () => {
    h.stillPending(pending.title)

    await h.decide([{ changeId: pending.title.id, decision: 'APPROVE', reason: 'ignored' }])

    expect(h.tx.releaseChange.update).toHaveBeenCalledWith({
      where: { id: pending.title.id },
      data: expect.objectContaining({ status: 'APPROVED', reason: null }),
    })
  })

  it('keeps the current public cover when only the title changes', async () => {
    h.stillPending(pending.title)

    await h.decide([{ changeId: pending.title.id, decision: 'APPROVE' }])

    expect(h.storage.deleteObject).not.toHaveBeenCalled()
  })

  it('never deletes a file for a title that merely looks like a cover key', async () => {
    h.stillPending({ ...pending.title, proposedValue: PENDING_COVER })

    await h.decide([{ changeId: pending.title.id, decision: 'REJECT', reason: 'Odd' }])

    expect(h.storage.deleteObject).not.toHaveBeenCalled()
  })

  it('refreshes catalogue caches when at least one change is approved', async () => {
    h.stillPending(pending.title, pending.recording)

    await h.decide([
      { changeId: pending.title.id, decision: 'APPROVE' },
      { changeId: pending.recording.id, decision: 'REJECT', reason: 'Keep it' },
    ])

    expect(h.albums.invalidateCatalogueCaches).toHaveBeenCalled()
    expect(h.tracks.invalidateCatalogueCaches).toHaveBeenCalled()
  })

  it('renames a release outside an album without touching albums', async () => {
    h.tx.$queryRaw.mockResolvedValue([{ ...live, albumId: null }] as never)
    h.stillPending(pending.title)

    await h.decide([{ changeId: pending.title.id, decision: 'APPROVE' }])

    expect(h.tx.release.update).toHaveBeenCalled()
    expect(h.albums.updateReleaseAlbumDetails).not.toHaveBeenCalled()
  })

  it('renames a recording that has no catalogue track yet', async () => {
    h.stillPending(pending.recording)
    h.tx.releaseTrack.findUnique.mockResolvedValue(null)

    await h.decide([{ changeId: pending.recording.id, decision: 'APPROVE' }])

    expect(h.tx.artistTrackDraft.update).toHaveBeenCalledWith({
      where: { id: 'draft-1' },
      data: { title: 'Night drive (Edit)' },
    })
    expect(h.tracks.updateReleaseTrackDetails).not.toHaveBeenCalled()
  })

  it('refuses an approved cover that was not published before the transaction', async () => {
    h.stillPending(pending.cover)
    h.prisma.releaseChange.findMany.mockResolvedValue([])

    await expect(h.decide([{ changeId: pending.cover.id, decision: 'APPROVE' }])).rejects.toThrow(
      new ConflictException(RELEASE_ERRORS.CHANGE_NOT_PENDING),
    )
    expect(h.tx.release.update).not.toHaveBeenCalled()
  })

  it('refuses to rename a recording that is no longer editable', async () => {
    h.stillPending({ ...pending.recording, draftId: null })

    await expect(
      h.decide([{ changeId: pending.recording.id, decision: 'APPROVE' }]),
    ).rejects.toThrow(new ConflictException(RELEASE_ERRORS.RECORDING_LOCKED))
    expect(h.tx.artistTrackDraft.update).not.toHaveBeenCalled()
  })
})
