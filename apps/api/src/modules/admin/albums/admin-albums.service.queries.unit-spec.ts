import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildAlbumWithArtist } from './__tests__/fixtures/admin-albums.fixtures'
import { AdminAlbumsService } from './admin-albums.service'
import { ALBUM_ROW_SELECT } from './orm'

const STAFF_ID = 'staff-1'

/** Query scoping and audit attribution of the operator album service. */
describe('AdminAlbumsService queries', () => {
  let service: AdminAlbumsService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    service = new AdminAlbumsService(prisma)
  })

  it('findAll counts with the same filters it lists with', async () => {
    prisma.album.findMany.mockResolvedValue([] as never)
    prisma.album.count.mockResolvedValue(0)

    await service.findAll({ artistId: 'artist-1', q: 'night' })

    const listWhere = prisma.album.findMany.mock.calls[0]?.[0]?.where
    expect(listWhere).toMatchObject({ artistId: 'artist-1' })
    expect(prisma.album.count).toHaveBeenCalledWith({ where: listWhere })
  })

  describe('restore', () => {
    it('reads only the deletedAt of the requested album before restoring', async () => {
      prisma.album.findFirst.mockResolvedValue(null)

      await expect(service.restore('album-7', STAFF_ID)).rejects.toThrow()

      expect(prisma.album.findFirst).toHaveBeenCalledWith({
        where: { id: 'album-7' },
        select: { deletedAt: true },
      })
    })

    it('records the staff id, reason and request context in the audit row', async () => {
      prisma.album.findFirst.mockResolvedValue(
        buildAlbumWithArtist({ deletedAt: new Date('2026-02-01T00:00:00Z') }) as never,
      )
      transaction.album.updateMany.mockResolvedValue({ count: 1 })
      transaction.album.findFirstOrThrow.mockResolvedValue(buildAlbumWithArtist() as never)

      await service.restore('album-1', STAFF_ID, 'appeal upheld', {
        requestId: 'req-9',
        ipAddress: '10.0.0.1',
      })

      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: {
          staffId: STAFF_ID,
          action: 'admin-albums.restore',
          entityType: 'admin-albums',
          entityId: 'album-1',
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

    it('reads the restored album back by id with the row projection', async () => {
      prisma.album.findFirst.mockResolvedValue(
        buildAlbumWithArtist({ deletedAt: new Date() }) as never,
      )
      transaction.album.updateMany.mockResolvedValue({ count: 1 })
      transaction.album.findFirstOrThrow.mockResolvedValue(buildAlbumWithArtist() as never)

      const result = await service.restore('album-1', STAFF_ID)

      expect(transaction.album.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: 'album-1' },
        select: ALBUM_ROW_SELECT,
      })
      expect(result).toMatchObject({ id: 'album-1', artistUsername: 'dj-test' })
    })
  })

  it('softDelete tells 404 from 409 by reading the requested album only', async () => {
    prisma.album.findFirst.mockResolvedValue(null)
    transaction.album.updateMany.mockResolvedValue({ count: 0 })

    await expect(service.softDelete('album-7', STAFF_ID)).rejects.toThrow()

    expect(prisma.album.findFirst).toHaveBeenCalledWith({
      where: { id: 'album-7' },
      select: { deletedAt: true },
    })
  })
})
