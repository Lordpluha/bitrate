import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildAdminArtist, buildArtist } from './__tests__/fixtures/admin-artists.fixtures'
import { AdminArtistsService } from './admin-artists.service'
import { ADMIN_ARTIST_SAFE_SELECT } from './orm'

const STAFF_ID = 'staff-1'
const CONTEXT = { requestId: 'req-9', ipAddress: '10.0.0.1' }

/** Row scoping and audit attribution of artist take-down, restore and session revocation. */
describe('AdminArtistsService audited writes', () => {
  let service: AdminArtistsService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    service = new AdminArtistsService(prisma)
  })

  describe('restore', () => {
    it('reads only the deletedAt of the requested artist before restoring', async () => {
      prisma.artist.findFirst.mockResolvedValue(null)

      await expect(service.restore('artist-7', STAFF_ID)).rejects.toThrow()

      expect(prisma.artist.findFirst).toHaveBeenCalledWith({
        where: { id: 'artist-7' },
        select: { deletedAt: true },
      })
    })

    it('reads the artist back with the safe projection and audits who restored it', async () => {
      prisma.artist.findFirst.mockResolvedValue(
        buildArtist({ deletedAt: new Date('2026-02-01T00:00:00Z') }) as never,
      )
      transaction.artist.updateMany.mockResolvedValue({ count: 1 })
      const restored = buildAdminArtist({ deletedAt: null })
      transaction.artist.findFirstOrThrow.mockResolvedValue(restored as never)

      const result = await service.restore('artist-1', STAFF_ID, 'appeal upheld', CONTEXT)

      expect(result).toBe(restored)
      expect(transaction.artist.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: 'artist-1' },
        select: ADMIN_ARTIST_SAFE_SELECT,
      })
      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: {
          staffId: STAFF_ID,
          action: 'admin-artists.restore',
          entityType: 'admin-artists',
          entityId: 'artist-1',
          ipAddress: '10.0.0.1',
          metadata: {
            reason: 'appeal upheld',
            before: { deletedAt: '2026-02-01T00:00:00.000Z' },
            after: { deletedAt: null },
            requestId: 'req-9',
          },
        },
      })
    })
  })

  it('softDelete tells 404 from 409 by reading the requested artist only', async () => {
    prisma.artist.findFirst.mockResolvedValue(null)
    transaction.artist.updateMany.mockResolvedValue({ count: 0 })

    await expect(service.softDelete('artist-7', STAFF_ID)).rejects.toThrow()

    expect(prisma.artist.findFirst).toHaveBeenCalledWith({
      where: { id: 'artist-7' },
      select: { deletedAt: true },
    })
  })

  describe('revokeSessions', () => {
    it('checks existence of the requested artist only', async () => {
      prisma.artist.findFirst.mockResolvedValue(null)

      await expect(service.revokeSessions('artist-7', STAFF_ID)).rejects.toThrow()

      expect(prisma.artist.findFirst).toHaveBeenCalledWith({
        where: { id: 'artist-7' },
        select: { id: true },
      })
    })

    it('audits the staff id, reason and request context', async () => {
      prisma.artist.findFirst.mockResolvedValue(buildArtist() as never)
      transaction.artistSession.deleteMany.mockResolvedValue({ count: 2 } as never)

      await service.revokeSessions('artist-1', STAFF_ID, 'account compromise', CONTEXT)

      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: {
          staffId: STAFF_ID,
          action: 'admin-artists.revoke-sessions',
          entityType: 'admin-artists',
          entityId: 'artist-1',
          ipAddress: '10.0.0.1',
          metadata: {
            reason: 'account compromise',
            before: {},
            after: { sessionsRevoked: 2 },
            requestId: 'req-9',
          },
        },
      })
    })
  })
})
