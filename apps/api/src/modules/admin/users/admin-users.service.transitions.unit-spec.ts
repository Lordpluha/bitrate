import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildAdminUser, buildUser } from './__tests__/fixtures/admin-users.fixtures'
import { AdminUsersService } from './admin-users.service'
import { ADMIN_USER_SAFE_SELECT } from './orm'

const STAFF_ID = 'staff-1'
const AUDIT_CONTEXT = { requestId: 'req-1', ipAddress: '10.0.0.1' }

/** The audit row the transaction wrote, as Prisma received it. */
type AuditRowData = {
  staffId: string
  ipAddress: string | null
  metadata: { reason: string | null; requestId?: string }
}

describe('AdminUsersService transitions', () => {
  let service: AdminUsersService
  let prisma: PrismaMock
  let playbackSessions: { revokeUser: jest.Mock<(userId: string) => Promise<void>> }
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  const auditRow = (): AuditRowData | undefined =>
    (transaction.auditLog.create.mock.calls[0]?.[0] as { data: AuditRowData } | undefined)?.data

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    playbackSessions = { revokeUser: jest.fn(async (_userId: string) => undefined) }
    service = new AdminUsersService(prisma, playbackSessions as never)
  })

  describe('restore', () => {
    beforeEach(() => {
      prisma.user.findFirst.mockResolvedValue(buildUser({ deletedAt: new Date() }) as never)
      transaction.user.updateMany.mockResolvedValue({ count: 1 })
      transaction.user.findFirstOrThrow.mockResolvedValue(
        buildAdminUser({ deletedAt: null }) as never,
      )
    })

    it('reads the current deletedAt of this user only', async () => {
      await service.restore('user-1', STAFF_ID)

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: { deletedAt: true },
      })
    })

    it('returns the restored user read back by id with the safe columns', async () => {
      const restored = buildAdminUser({ deletedAt: null })
      transaction.user.findFirstOrThrow.mockResolvedValue(restored as never)

      const result = await service.restore('user-1', STAFF_ID)

      expect(result).toBe(restored)
      expect(transaction.user.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: ADMIN_USER_SAFE_SELECT,
      })
    })

    it('audits the operator, reason and request context', async () => {
      await service.restore('user-1', STAFF_ID, 'appeal upheld', AUDIT_CONTEXT)

      expect(auditRow()).toMatchObject({
        staffId: STAFF_ID,
        ipAddress: '10.0.0.1',
        metadata: { reason: 'appeal upheld', requestId: 'req-1' },
      })
    })

    it('leaves playback sessions alone', async () => {
      await service.restore('user-1', STAFF_ID)

      expect(playbackSessions.revokeUser).not.toHaveBeenCalled()
    })
  })

  describe('softDelete', () => {
    it('reads the deleted user back by id', async () => {
      transaction.user.updateMany.mockResolvedValue({ count: 1 })
      transaction.userSession.deleteMany.mockResolvedValue({ count: 0 } as never)
      transaction.user.findFirstOrThrow.mockResolvedValue(
        buildAdminUser({ deletedAt: new Date() }) as never,
      )

      await service.softDelete('user-1', STAFF_ID)

      expect(transaction.user.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: ADMIN_USER_SAFE_SELECT,
      })
    })
  })

  describe('revokeSessions', () => {
    beforeEach(() => {
      prisma.user.findFirst.mockResolvedValue(buildUser() as never)
      transaction.userSession.deleteMany.mockResolvedValue({ count: 1 } as never)
    })

    it('checks that this user exists, reading only its id', async () => {
      await service.revokeSessions('user-1', STAFF_ID)

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: { id: true },
      })
    })

    it('audits the operator, reason and request context', async () => {
      await service.revokeSessions('user-1', STAFF_ID, 'compromised', AUDIT_CONTEXT)

      expect(auditRow()).toMatchObject({
        staffId: STAFF_ID,
        ipAddress: '10.0.0.1',
        metadata: { reason: 'compromised', requestId: 'req-1' },
      })
    })
  })
})
