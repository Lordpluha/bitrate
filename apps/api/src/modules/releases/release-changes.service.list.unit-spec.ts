import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import {
  ARTIST_ID,
  type ChangesHarness,
  changeRecord,
  createChangesHarness,
  PENDING_COVER,
  RELEASE_ID,
  SIGNED_URL,
} from './release-changes.service.fixtures'

describe('ReleaseChangesService.list', () => {
  let h: ChangesHarness

  /** The stored changes, newest first, each with its request's reviewer message. */
  const stored = (...changes: object[]) =>
    h.prisma.releaseChange.findMany.mockResolvedValue(changes as never)

  const listedIds = async () =>
    (await h.service.list(ARTIST_ID, RELEASE_ID)).data.map((change) => change.id)

  beforeEach(() => {
    h = createChangesHarness()
    h.prisma.release.findFirst.mockResolvedValue({ id: RELEASE_ID } as never)
    stored()
  })

  it('looks the release up among the live releases of the artist', async () => {
    await h.service.list(ARTIST_ID, RELEASE_ID)

    expect(h.prisma.release.findFirst).toHaveBeenCalledWith({
      where: { id: RELEASE_ID, ownerArtistId: ARTIST_ID, deletedAt: null },
      select: { id: true },
    })
  })

  it('answers 404 for a release the artist does not own', async () => {
    h.prisma.release.findFirst.mockResolvedValue(null)

    await expect(h.service.list(ARTIST_ID, RELEASE_ID)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
    expect(h.prisma.releaseChange.findMany).not.toHaveBeenCalled()
  })

  it('reads at most 200 changes of the release, newest first, with reviewer messages', async () => {
    await h.service.list(ARTIST_ID, RELEASE_ID)

    expect(h.prisma.releaseChange.findMany).toHaveBeenCalledWith({
      where: { releaseId: RELEASE_ID },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
      select: expect.objectContaining({
        id: true,
        field: true,
        status: true,
        request: { select: { message: true } },
      }),
    })
  })

  it('returns an empty list when the release has no changes', async () => {
    await expect(h.service.list(ARTIST_ID, RELEASE_ID)).resolves.toEqual({ data: [] })
  })

  it('shows every pending change', async () => {
    stored(
      { ...changeRecord({ id: 'a' }), request: { message: null } },
      { ...changeRecord({ id: 'b' }), request: { message: null } },
    )

    expect(await listedIds()).toEqual(['a', 'b'])
  })

  it('hides withdrawn and cancelled changes', async () => {
    stored(
      { ...changeRecord({ id: 'withdrawn', status: 'WITHDRAWN' }), request: { message: null } },
      { ...changeRecord({ id: 'cancelled', status: 'CANCELLED' }), request: { message: null } },
      { ...changeRecord({ id: 'approved', status: 'APPROVED' }), request: { message: null } },
    )

    expect(await listedIds()).toEqual(['approved'])
  })

  it('keeps only the latest decision for each target', async () => {
    stored(
      { ...changeRecord({ id: 'new-title', status: 'REJECTED' }), request: { message: 'No' } },
      { ...changeRecord({ id: 'old-title', status: 'APPROVED' }), request: { message: null } },
      {
        ...changeRecord({ id: 'old-cover', field: 'RELEASE_COVER', status: 'APPROVED' }),
        request: { message: null },
      },
    )

    expect(await listedIds()).toEqual(['new-title', 'old-cover'])
  })

  it('still shows a pending change next to the latest decision for its target', async () => {
    stored(
      { ...changeRecord({ id: 'pending' }), request: { message: null } },
      { ...changeRecord({ id: 'decided', status: 'APPROVED' }), request: { message: null } },
      { ...changeRecord({ id: 'older', status: 'REJECTED' }), request: { message: null } },
    )

    expect(await listedIds()).toEqual(['pending', 'decided'])
  })

  it('tells recordings apart by their draft', async () => {
    const recording = (id: string, draftId: string) => ({
      ...changeRecord({ id, field: 'RECORDING_TITLE', draftId, status: 'APPROVED' }),
      request: { message: null },
    })
    stored(recording('r1', 'draft-1'), recording('r2', 'draft-2'), recording('r3', 'draft-1'))

    expect(await listedIds()).toEqual(['r1', 'r2'])
  })

  it('returns client views with the reviewer message of each change', async () => {
    stored(
      {
        ...changeRecord({ id: 'cover', field: 'RELEASE_COVER', proposedValue: PENDING_COVER }),
        request: { message: null },
      },
      {
        ...changeRecord({ id: 'title', status: 'REJECTED', reason: 'Typo' }),
        request: { message: 'Please fix the spelling' },
      },
    )

    const { data } = await h.service.list(ARTIST_ID, RELEASE_ID)

    expect(data).toEqual([
      expect.objectContaining({ id: 'cover', proposedValue: SIGNED_URL, reviewerMessage: null }),
      expect.objectContaining({
        id: 'title',
        recordingId: null,
        proposedValue: 'Second light',
        reason: 'Typo',
        reviewerMessage: 'Please fix the spelling',
      }),
    ])
    expect(data[0]).not.toHaveProperty('request')
  })
})
