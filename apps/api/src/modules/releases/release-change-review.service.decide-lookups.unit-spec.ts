import { beforeEach, describe, expect, it } from '@jest/globals'
import { untypedSpy } from '@test/mocks'
import {
  createReviewHarness,
  pending,
  REQUEST_ID,
  type ReviewHarness,
} from './release-change-review.service.fixtures'

/**
 * The decision reads and writes only rows of the request being decided; a lookup without its
 * filter would decide or count another request's changes.
 */
describe('ReleaseChangeReviewService.decide lookups', () => {
  let h: ReviewHarness

  beforeEach(() => {
    h = createReviewHarness()
  })

  it('reads the request, its decided pending changes and what is still pending', async () => {
    h.stillPending(pending.title, pending.recording)
    h.tx.releaseTrack.findUnique.mockResolvedValue({ trackId: 'track-1' } as never)

    await h.decide(
      [
        { changeId: pending.title.id, decision: 'APPROVE' },
        { changeId: pending.recording.id, decision: 'APPROVE' },
      ],
      'Done',
    )

    expect(h.tx.releaseChangeRequest.findUnique).toHaveBeenCalledWith({
      where: { id: REQUEST_ID },
      select: { id: true, releaseId: true },
    })
    expect(h.tx.releaseChange.findMany).toHaveBeenCalledWith({
      where: {
        requestId: REQUEST_ID,
        id: { in: [pending.title.id, pending.recording.id] },
        status: 'PENDING',
      },
      select: { id: true, field: true, draftId: true, proposedValue: true },
    })
    expect(h.tx.releaseChange.count).toHaveBeenCalledWith({
      where: { requestId: REQUEST_ID, status: 'PENDING' },
    })
    expect(h.tx.releaseChangeRequest.update).toHaveBeenCalledWith({
      where: { id: REQUEST_ID },
      data: { message: 'Done', closedAt: expect.any(Date) },
      select: { id: true },
    })
    expect(h.tx.releaseTrack.findUnique).toHaveBeenCalledWith({
      where: { draftId: 'draft-1' },
      select: { trackId: true },
    })
  })

  it('looks up only the approved changes when publishing covers', async () => {
    h.stillPending(pending.title, pending.cover)
    h.prisma.releaseChange.findMany.mockResolvedValue([pending.cover] as never)

    await h.decide([
      { changeId: pending.title.id, decision: 'REJECT', reason: 'No' },
      { changeId: pending.cover.id, decision: 'APPROVE' },
    ])

    expect(h.prisma.releaseChange.findMany).toHaveBeenCalledWith({
      where: {
        requestId: REQUEST_ID,
        id: { in: [pending.cover.id] },
        field: 'RELEASE_COVER',
        status: 'PENDING',
      },
      select: { id: true, proposedValue: true },
    })
  })

  it('skips the cover lookup when nothing is approved', async () => {
    h.stillPending(pending.cover)

    await h.decide([{ changeId: pending.cover.id, decision: 'REJECT', reason: 'Blurry' }])

    expect(h.prisma.releaseChange.findMany).not.toHaveBeenCalled()
  })

  it('keeps the original content type of a published cover', async () => {
    h.stillPending(pending.cover)
    h.prisma.releaseChange.findMany.mockResolvedValue([pending.cover] as never)

    await h.decide([{ changeId: pending.cover.id, decision: 'APPROVE' }])

    expect(h.storage.upload).toHaveBeenCalledWith(
      expect.stringMatching(/^releases\/covers\/[\w-]+\.png$/),
      expect.anything(),
      'image/png',
    )
  })

  it('uploads a cover of unknown type as a generic binary', async () => {
    h.stillPending(pending.cover)
    h.prisma.releaseChange.findMany.mockResolvedValue([pending.cover] as never)
    h.storage.getObjectStream.mockResolvedValue({ stream: undefined } as never)

    await h.decide([{ changeId: pending.cover.id, decision: 'APPROVE' }])

    expect(untypedSpy(h.storage.upload)).toHaveBeenCalledWith(
      expect.any(String),
      undefined,
      'application/octet-stream',
    )
  })
})
