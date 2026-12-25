import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it } from '@jest/globals'
import type { ReleaseChangeReviewService } from '@modules/releases/release-change-review.service'
import type { ReleaseChangesService } from '@modules/releases/release-changes.service'
import type { ReleasePublishingService } from '@modules/releases/release-publishing.service'
import { NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { AdminReleasesService } from './admin-releases.service'

const RELEASE_ID = 'release-1'
const STAFF_ID = 'staff-1'
const EXPECTED_UPDATED_AT = '2026-10-01T10:00:00.000Z'
const AUDIT = { requestId: 'req-1', ipAddress: '127.0.0.1' }

const ROW = {
  id: RELEASE_ID,
  title: 'First light',
  type: 'SINGLE',
  status: 'SUBMITTED',
  cover: null,
  submittedAt: new Date('2026-10-01T09:00:00.000Z'),
  updatedAt: new Date(EXPECTED_UPDATED_AT),
  owner: { id: 'artist-1', username: 'dj-test' },
  _count: { trackDrafts: 2 },
}

const REVIEW = {
  id: 'review-1',
  decision: 'APPROVED',
  message: null,
  createdAt: new Date(),
  staff: { username: 'mod' },
}

describe('AdminReleasesService queue and decisions', () => {
  let service: AdminReleasesService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    service = new AdminReleasesService(
      prisma,
      mockDeep<StorageService>(),
      mockDeep<ReleasePublishingService>(),
      mockDeep<ReleaseChangeReviewService>(),
      mockDeep<ReleaseChangesService>(),
    )
  })

  describe('list', () => {
    it('pages the queue oldest submission first and flattens each row', async () => {
      prisma.release.findMany.mockResolvedValue([ROW] as never)
      prisma.release.count.mockResolvedValue(7)

      const result = await service.list({ page: 2, limit: 5, status: 'SUBMITTED' })

      expect(result).toEqual({
        data: [
          {
            id: RELEASE_ID,
            title: 'First light',
            type: 'SINGLE',
            status: 'SUBMITTED',
            cover: null,
            submittedAt: ROW.submittedAt,
            updatedAt: ROW.updatedAt,
            artistId: 'artist-1',
            artistUsername: 'dj-test',
            trackCount: 2,
          },
        ],
        total: 7,
        page: 2,
        limit: 5,
      })
      const where: Prisma.ReleaseWhereInput = { deletedAt: null, status: 'SUBMITTED' }
      expect(prisma.release.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where,
          orderBy: [{ submittedAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
          skip: 5,
          take: 5,
        }),
      )
      expect(prisma.release.count).toHaveBeenCalledWith({ where })
    })
  })

  describe('detail', () => {
    it('never shows a deleted or draft release', async () => {
      prisma.release.findFirst.mockResolvedValue(null)

      await expect(service.detail(RELEASE_ID)).rejects.toThrow(NotFoundException)
      expect(prisma.release.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: RELEASE_ID, deletedAt: null, status: { not: 'DRAFT' } },
        }),
      )
    })
  })

  describe('approve', () => {
    beforeEach(() => {
      transaction.release.updateManyAndReturn.mockResolvedValue([
        { id: RELEASE_ID, status: 'READY', updatedAt: new Date() },
      ] as never)
      transaction.releaseReview.create.mockResolvedValue(REVIEW as never)
    })

    it('stores an approval without a message as null and audits it as an approval', async () => {
      const result = await service.approve(
        RELEASE_ID,
        STAFF_ID,
        { expectedUpdatedAt: EXPECTED_UPDATED_AT },
        AUDIT,
      )

      expect(result.review).toMatchObject({ id: 'review-1', reviewerUsername: 'mod' })
      expect(transaction.releaseReview.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { decision: 'APPROVED', message: null, releaseId: RELEASE_ID, staffId: STAFF_ID },
        }),
      )
      expect(transaction.release.updateManyAndReturn).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'READY' } }),
      )
      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: 'release.approve',
          metadata: expect.objectContaining({
            reason: null,
            before: { status: 'SUBMITTED' },
            after: { status: 'READY' },
          }),
        }),
      })
    })

    it('keeps the reviewer message of an approval', async () => {
      await service.approve(
        RELEASE_ID,
        STAFF_ID,
        { expectedUpdatedAt: EXPECTED_UPDATED_AT, message: 'Looks great' },
        AUDIT,
      )

      expect(transaction.releaseReview.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ decision: 'APPROVED', message: 'Looks great' }),
        }),
      )
    })

    it('checks only live releases when telling a missing release from a changed one', async () => {
      transaction.release.updateManyAndReturn.mockResolvedValue([])
      transaction.release.findFirst.mockResolvedValue(null)

      await expect(
        service.approve(RELEASE_ID, STAFF_ID, { expectedUpdatedAt: EXPECTED_UPDATED_AT }, AUDIT),
      ).rejects.toThrow(NotFoundException)
      expect(transaction.release.findFirst).toHaveBeenCalledWith({
        where: { id: RELEASE_ID, deletedAt: null },
        select: { id: true },
      })
    })
  })
})
