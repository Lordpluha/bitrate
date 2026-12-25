import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { buildPlaylistWithOwner } from './__tests__/fixtures/admin-playlists.fixtures'
import { AdminPlaylistsService } from './admin-playlists.service'
import { PLAYLIST_ROW_SELECT } from './orm'

const STAFF_ID = 'staff-1'
const DELETED_AT = new Date('2026-02-01T08:00:00.000Z')
const AUDIT_CONTEXT = { requestId: 'req-1', ipAddress: '10.0.0.1' }

/** Which rows the service reads, and the audit trail it reads back, for each operator action. */
describe('AdminPlaylistsService queries', () => {
  let service: AdminPlaylistsService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    service = new AdminPlaylistsService(prisma)
  })

  describe('setVisibility', () => {
    it('reads the current visibility of exactly the target playlist', async () => {
      prisma.playlist.findFirst.mockResolvedValue(buildPlaylistWithOwner() as never)
      transaction.playlist.updateMany.mockResolvedValue({ count: 1 })
      transaction.playlist.findFirstOrThrow.mockResolvedValue(
        buildPlaylistWithOwner({ isPublic: false }) as never,
      )

      await service.setVisibility('playlist-1', false, STAFF_ID)

      expect(prisma.playlist.findFirst).toHaveBeenCalledWith({
        where: { id: 'playlist-1' },
        select: { isPublic: true },
      })
    })

    it('reloads exactly the updated playlist as an operator row', async () => {
      prisma.playlist.findFirst.mockResolvedValue(buildPlaylistWithOwner() as never)
      transaction.playlist.updateMany.mockResolvedValue({ count: 1 })
      transaction.playlist.findFirstOrThrow.mockResolvedValue(
        buildPlaylistWithOwner({ isPublic: false }) as never,
      )

      await service.setVisibility('playlist-1', false, STAFF_ID)

      expect(transaction.playlist.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: 'playlist-1' },
        select: PLAYLIST_ROW_SELECT,
      })
    })

    it('reads only the latest hide/unhide action of this playlist before unhiding', async () => {
      prisma.playlist.findFirst.mockResolvedValue(
        buildPlaylistWithOwner({ isPublic: false }) as never,
      )
      prisma.auditLog.findFirst.mockResolvedValue({ action: 'admin-playlists.hide' } as never)
      transaction.playlist.updateMany.mockResolvedValue({ count: 1 })
      transaction.playlist.findFirstOrThrow.mockResolvedValue(buildPlaylistWithOwner() as never)

      await service.setVisibility('playlist-1', true, STAFF_ID)

      expect(prisma.auditLog.findFirst).toHaveBeenCalledWith({
        where: {
          entityType: 'admin-playlists',
          entityId: 'playlist-1',
          action: { in: ['admin-playlists.hide', 'admin-playlists.unhide'] },
        },
        orderBy: { createdAt: 'desc' },
        select: { action: true },
      })
    })
  })

  describe('softDelete', () => {
    it('reloads exactly the taken-down playlist as an operator row', async () => {
      prisma.playlist.findFirst.mockResolvedValue(buildPlaylistWithOwner() as never)
      transaction.playlist.updateMany.mockResolvedValue({ count: 1 })
      transaction.playlist.findFirstOrThrow.mockResolvedValue(
        buildPlaylistWithOwner({ deletedAt: DELETED_AT }) as never,
      )

      await service.softDelete('playlist-1', STAFF_ID)

      expect(transaction.playlist.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: 'playlist-1' },
        select: PLAYLIST_ROW_SELECT,
      })
    })
  })

  describe('restore', () => {
    it('reads the deletion state of exactly the target playlist', async () => {
      prisma.playlist.findFirst.mockResolvedValue(
        buildPlaylistWithOwner({ deletedAt: DELETED_AT }) as never,
      )
      transaction.playlist.updateMany.mockResolvedValue({ count: 1 })
      transaction.playlist.findFirstOrThrow.mockResolvedValue(buildPlaylistWithOwner() as never)

      await service.restore('playlist-1', STAFF_ID)

      expect(prisma.playlist.findFirst).toHaveBeenCalledWith({
        where: { id: 'playlist-1' },
        select: { deletedAt: true },
      })
    })

    it('audits the restore with the operator, reason and request context', async () => {
      prisma.playlist.findFirst.mockResolvedValue(
        buildPlaylistWithOwner({ deletedAt: DELETED_AT }) as never,
      )
      transaction.playlist.updateMany.mockResolvedValue({ count: 1 })
      transaction.playlist.findFirstOrThrow.mockResolvedValue(buildPlaylistWithOwner() as never)

      await service.restore('playlist-1', STAFF_ID, 'appeal upheld', AUDIT_CONTEXT)

      expect(transaction.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          staffId: STAFF_ID,
          action: 'admin-playlists.restore',
          entityId: 'playlist-1',
          ipAddress: '10.0.0.1',
          metadata: expect.objectContaining({ reason: 'appeal upheld', requestId: 'req-1' }),
        }),
      })
    })
  })
})
