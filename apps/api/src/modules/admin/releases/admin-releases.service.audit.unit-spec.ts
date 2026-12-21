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
const AUDIT = { requestId: 'req-1', ipAddress: '127.0.0.1' }
const CHANGE_A = '11111111-1111-4111-8111-111111111111'
const CHANGE_B = '22222222-2222-4222-8222-222222222222'
const CHANGE_C = '33333333-3333-4333-8333-333333333333'

describe('AdminReleasesService audited operations', () => {
  let service: AdminReleasesService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>
  let publishing: DeepMockProxy<ReleasePublishingService>
  let changeReview: DeepMockProxy<ReleaseChangeReviewService>
  let changes: DeepMockProxy<ReleaseChangesService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    publishing = mockDeep<ReleasePublishingService>()
    changeReview = mockDeep<ReleaseChangeReviewService>()
    changes = mockDeep<ReleaseChangesService>()
    service = new AdminReleasesService(
      prisma,
      mockDeep<StorageService>(),
      publishing,
      changeReview,
      changes,
    )
  })

  describe('takeDown', () => {
    it('refuses a missing release without touching publishing', async () => {
      prisma.release.findFirst.mockResolvedValue(null)

      await expect(service.takeDown(RELEASE_ID, STAFF_ID, AUDIT)).rejects.toThrow(
        NotFoundException,
      )
      expect(publishing.takeDown).not.toHaveBeenCalled()
      expect(transaction.auditLog.create).not.toHaveBeenCalled()
    })

    it('returns the taken-down release and audits the status it had', async () => {
      prisma.release.findFirst.mockResolvedValue({ status: 'RELEASED' } as never)
      publishing.takeDown.mockResolvedValue({ id: RELEASE_ID } as never)

      const result = await service.takeDown(RELEASE_ID, STAFF_ID, AUDIT)

      expect(result).toEqual({ id: RELEASE_ID })
      expect(prisma.release.findFirst).toHaveBeenCalledWith({
        where: { id: RELEASE_ID, deletedAt: null },
        select: { status: true },
      })
      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: {
          staffId: STAFF_ID,
          action: 'release.take-down',
          entityType: 'release',
          entityId: RELEASE_ID,
          ipAddress: '127.0.0.1',
          metadata: {
            reason: null,
            before: { status: 'RELEASED' },
            after: { status: 'UNPUBLISHED' },
            requestId: 'req-1',
          },
        },
      })
    })
  })

  describe('retryPublishing', () => {
    it('returns the restarted release and audits the failed-to-publishing move', async () => {
      publishing.retry.mockResolvedValue({ id: RELEASE_ID, status: 'PUBLISHING' } as never)

      const result = await service.retryPublishing(RELEASE_ID, STAFF_ID, AUDIT)

      expect(result).toEqual({ id: RELEASE_ID, status: 'PUBLISHING' })
      expect(publishing.retry).toHaveBeenCalledWith(RELEASE_ID)
      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: {
          staffId: STAFF_ID,
          action: 'release.retry-publishing',
          entityType: 'release',
          entityId: RELEASE_ID,
          ipAddress: '127.0.0.1',
          metadata: {
            reason: null,
            before: { status: 'PUBLISH_FAILED' },
            after: { status: 'PUBLISHING' },
            requestId: 'req-1',
          },
        },
      })
    })
  })

  describe('change requests', () => {
    it('returns the change-review list, stats and detail', async () => {
      const page = { data: [], total: 0, page: 1, limit: 20 }
      changeReview.list.mockResolvedValue(page as never)
      changeReview.stats.mockResolvedValue({ open: 3 } as never)
      changeReview.detail.mockResolvedValue({ id: RELEASE_ID } as never)
      const query = { page: 1, limit: 20, status: 'OPEN' as const }

      await expect(service.listChangeRequests(query)).resolves.toBe(page)
      await expect(service.changeRequestStats()).resolves.toEqual({ open: 3 })
      await expect(service.changeRequest(RELEASE_ID)).resolves.toEqual({ id: RELEASE_ID })
      expect(changeReview.list).toHaveBeenCalledWith(query)
      expect(changeReview.detail).toHaveBeenCalledWith(RELEASE_ID)
    })

    it('decides the changes, audits which were approved or rejected and returns the detail', async () => {
      changeReview.detail.mockResolvedValue({ id: RELEASE_ID } as never)
      const input = {
        message: 'Thanks',
        decisions: [
          { changeId: CHANGE_A, decision: 'APPROVE' as const },
          { changeId: CHANGE_B, decision: 'REJECT' as const, reason: 'Wrong year' },
          { changeId: CHANGE_C, decision: 'APPROVE' as const },
        ],
      }

      const result = await service.decideChanges(RELEASE_ID, STAFF_ID, input, AUDIT)

      expect(result).toEqual({ id: RELEASE_ID })
      expect(changeReview.decide).toHaveBeenCalledWith(RELEASE_ID, STAFF_ID, input)
      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: {
          staffId: STAFF_ID,
          action: 'release.changes.decide',
          entityType: 'release-change-request',
          entityId: RELEASE_ID,
          ipAddress: '127.0.0.1',
          metadata: {
            reason: 'Thanks',
            before: { pending: [CHANGE_A, CHANGE_B, CHANGE_C] },
            after: { approved: [CHANGE_A, CHANGE_C], rejected: [CHANGE_B] },
            requestId: 'req-1',
          },
        },
      })
    })
  })
})
