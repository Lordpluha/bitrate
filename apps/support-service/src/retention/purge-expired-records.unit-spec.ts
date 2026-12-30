import { describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { purgeExpiredRecords } from './purge-expired-records.js'

describe('purgeExpiredRecords', () => {
  it('deletes expired rows, and handled updates Telegram can no longer repeat', async () => {
    const table = () => ({ deleteMany: vi.fn(async (_args: unknown) => ({ count: 0 })) })
    const prisma = { lease: table(), contactRate: table(), handledTelegramUpdate: table() }
    const now = new Date('2026-12-30T10:00:00Z')

    await purgeExpiredRecords(prisma as unknown as PrismaService, now)

    const expired = { where: { expiresAt: { lte: now } } }
    expect(prisma.lease.deleteMany).toHaveBeenCalledWith(expired)
    expect(prisma.contactRate.deleteMany).toHaveBeenCalledWith(expired)
    expect(prisma.handledTelegramUpdate.deleteMany).toHaveBeenCalledWith({
      where: { createdAt: { lt: new Date('2026-12-28T10:00:00Z') } },
    })
  })
})
