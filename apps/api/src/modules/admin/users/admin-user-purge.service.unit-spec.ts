import { beforeEach, describe, expect, it } from '@jest/globals'
import type { AccountPurgeService } from '@modules/users/account-purge/account-purge.service'
import type { Prisma } from '@prisma/client'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { AdminUserPurgeService } from './admin-user-purge.service'
import { UserNotFoundException } from './errors'

describe('AdminUserPurgeService.purge', () => {
  let accounts: DeepMockProxy<AccountPurgeService>
  let tx: DeepMockProxy<Prisma.TransactionClient>
  let service: AdminUserPurgeService

  beforeEach(() => {
    accounts = mockDeep<AccountPurgeService>()
    tx = mockDeep<Prisma.TransactionClient>()
    accounts.purge.mockImplementation(async ({ within }) => {
      await within?.(tx)
      return true
    })
    service = new AdminUserPurgeService(accounts)
  })

  it('purges the user and audits it inside the purge transaction', async () => {
    await expect(
      service.purge('u1', { staffId: 'staff-1', reason: 'gdpr', requestId: 'req-1' }),
    ).resolves.toBeUndefined()

    expect(accounts.purge).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u1' }))
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        staffId: 'staff-1',
        action: 'admin-users.purge',
        entityType: 'admin-users',
        entityId: 'u1',
        ipAddress: null,
        metadata: { reason: 'gdpr', before: {}, after: { purged: true }, requestId: 'req-1' },
      },
    })
  })

  it('throws not-found when there is no user to purge', async () => {
    accounts.purge.mockResolvedValue(false)

    await expect(service.purge('missing', { staffId: 'staff-1' })).rejects.toThrow(
      UserNotFoundException,
    )
  })
})
