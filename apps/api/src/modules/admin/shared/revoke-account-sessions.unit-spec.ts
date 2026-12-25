import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { revokeAccountSessions } from './revoke-account-sessions'

describe('revokeAccountSessions', () => {
  let prisma: PrismaMock
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    tx = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(tx),
    )
  })

  const run = (exists: boolean) =>
    revokeAccountSessions({
      prisma,
      exists: async () => exists,
      notFound: () => new NotFoundException('User u1 not found'),
      revoke: async () => ({ count: 4 }),
      entityType: 'user',
      entityId: 'u1',
      actor: { staffId: 'staff-1', reason: 'compromised' },
    })

  it('returns the revoked count and audits it as the after state', async () => {
    await expect(run(true)).resolves.toEqual({ revoked: 4 })

    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        staffId: 'staff-1',
        action: 'user.revoke-sessions',
        entityType: 'user',
        entityId: 'u1',
        metadata: { reason: 'compromised', before: {}, after: { sessionsRevoked: 4 } },
      }),
    })
  })

  it('throws the caller not-found error and opens no transaction for a missing account', async () => {
    await expect(run(false)).rejects.toThrow(NotFoundException)
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})
