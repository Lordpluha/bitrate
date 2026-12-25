import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { RELEASE_ERRORS } from './errors'
import {
  createReviewHarness,
  REQUEST_ID,
  type ReviewHarness,
} from './release-change-review.service.fixtures'

const CREATED_AT = new Date('2026-12-01T09:00:00Z')

const queueRow = {
  id: REQUEST_ID,
  releaseId: 'release-1',
  createdAt: CREATED_AT,
  closedAt: null,
  release: { title: 'First light', cover: '/static/c.jpg', owner: { username: 'nova' } },
  changes: [{ status: 'PENDING' }, { status: 'APPROVED' }, { status: 'PENDING' }],
}

describe('ReleaseChangeReviewService queue and detail', () => {
  let h: ReviewHarness

  beforeEach(() => {
    h = createReviewHarness()
  })

  it('lists open requests oldest first with their pending counts', async () => {
    h.prisma.releaseChangeRequest.findMany.mockResolvedValue([queueRow] as never)
    h.prisma.releaseChangeRequest.count.mockResolvedValue(7)

    const result = await h.service.list({ status: 'OPEN', page: 2, limit: 5 })

    expect(h.prisma.releaseChangeRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { closedAt: null },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: 5,
        take: 5,
      }),
    )
    expect(h.prisma.releaseChangeRequest.count).toHaveBeenCalledWith({
      where: { closedAt: null },
    })
    expect(result).toEqual({
      data: [
        {
          id: REQUEST_ID,
          releaseId: 'release-1',
          createdAt: CREATED_AT,
          closedAt: null,
          releaseTitle: 'First light',
          releaseCover: '/static/c.jpg',
          artistUsername: 'nova',
          changeCount: 3,
          pendingCount: 2,
        },
      ],
      total: 7,
      page: 2,
      limit: 5,
    })
  })

  it('lists closed requests most recently closed first', async () => {
    h.prisma.releaseChangeRequest.findMany.mockResolvedValue([
      { ...queueRow, changes: [{ status: 'REJECTED' }] },
    ] as never)
    h.prisma.releaseChangeRequest.count.mockResolvedValue(1)

    const result = await h.service.list({ status: 'CLOSED' })

    expect(h.prisma.releaseChangeRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { closedAt: { not: null } },
        orderBy: [{ closedAt: 'desc' }, { id: 'desc' }],
        skip: 0,
        take: 20,
      }),
    )
    expect(h.prisma.releaseChangeRequest.count).toHaveBeenCalledWith({
      where: { closedAt: { not: null } },
    })
    expect(result.data[0]).toMatchObject({ changeCount: 1, pendingCount: 0 })
    expect(result).toMatchObject({ total: 1, page: 1, limit: 20 })
  })

  it('counts only open requests for the stats badge', async () => {
    h.prisma.releaseChangeRequest.count.mockResolvedValue(4)

    await expect(h.service.stats()).resolves.toEqual({ open: 4 })
    expect(h.prisma.releaseChangeRequest.count).toHaveBeenCalledWith({
      where: { closedAt: null },
    })
  })

  it('reports an unknown request in the detail view', async () => {
    h.prisma.releaseChangeRequest.findUnique.mockResolvedValue(null)

    await expect(h.service.detail('missing')).rejects.toThrow(
      new NotFoundException(RELEASE_ERRORS.CHANGE_REQUEST_NOT_FOUND),
    )
  })

  it('shows the release, its artist and each change with its reviewer', async () => {
    const change = {
      id: 'change-1',
      requestId: REQUEST_ID,
      field: 'RECORDING_TITLE',
      draftId: 'draft-1',
      previousValue: 'Night drive',
      proposedValue: 'Night drive (Edit)',
      status: 'APPROVED',
      reason: null,
      decidedAt: CREATED_AT,
      createdAt: CREATED_AT,
    }
    h.prisma.releaseChangeRequest.findUnique.mockResolvedValue({
      id: REQUEST_ID,
      releaseId: 'release-1',
      message: 'Thanks',
      closedAt: null,
      createdAt: CREATED_AT,
      release: {
        id: 'release-1',
        title: 'First light',
        cover: null,
        status: 'RELEASED',
        unpublishedBy: null,
        owner: { id: 'artist-1', username: 'nova' },
      },
      changes: [
        { ...change, staff: { username: 'moderator' } },
        { ...change, id: 'change-2', status: 'PENDING', staff: null },
      ],
    } as never)

    const detail = await h.service.detail(REQUEST_ID)

    expect(h.prisma.releaseChangeRequest.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: REQUEST_ID } }),
    )
    expect(detail).toMatchObject({
      id: REQUEST_ID,
      message: 'Thanks',
      release: {
        id: 'release-1',
        title: 'First light',
        cover: null,
        status: 'RELEASED',
        unpublishedBy: null,
        artistId: 'artist-1',
        artistUsername: 'nova',
      },
    })
    expect(detail.changes).toEqual([
      expect.objectContaining({
        id: 'change-1',
        recordingId: 'draft-1',
        proposedValue: 'Night drive (Edit)',
        reviewerUsername: 'moderator',
      }),
      expect.objectContaining({ id: 'change-2', reviewerUsername: null }),
    ])
  })
})
