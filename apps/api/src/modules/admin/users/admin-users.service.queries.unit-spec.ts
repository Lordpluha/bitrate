import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildAdminUser, buildUser } from './__tests__/fixtures/admin-users.fixtures'
import { AdminUsersService } from './admin-users.service'

const NOW = new Date('2026-12-01T12:00:00.000Z')

describe('AdminUsersService reads', () => {
  let service: AdminUsersService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    const playbackSessions = { revokeUser: jest.fn(async (_userId: string) => undefined) }
    service = new AdminUsersService(prisma, playbackSessions as never)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('findAll', () => {
    it('counts only the users the page filter matches', async () => {
      prisma.user.findMany.mockResolvedValue([] as never)
      prisma.user.count.mockResolvedValue(0)

      await service.findAll({ status: 'deactivated' })

      expect(prisma.user.count).toHaveBeenCalledWith({ where: { deletedAt: { not: null } } })
    })
  })

  describe('findById', () => {
    beforeEach(() => {
      prisma.user.findFirst.mockResolvedValue(buildAdminUser() as never)
      prisma.playlist.count.mockResolvedValue(0)
      prisma.userLikedTrack.count.mockResolvedValue(0)
      prisma.listeningHistory.count.mockResolvedValue(0)
      prisma.moderationReport.count.mockResolvedValue(0)
      prisma.userSession.count.mockResolvedValue(0)
    })

    it("scopes every activity count to the user's own rows", async () => {
      await service.findById('user-1')

      expect(prisma.userLikedTrack.count).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
      expect(prisma.listeningHistory.count).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
      expect(prisma.moderationReport.count).toHaveBeenCalledWith({
        where: { reporterId: 'user-1' },
      })
    })

    it('counts only sessions that have not expired yet', async () => {
      jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] })

      await service.findById('user-1')

      expect(prisma.userSession.count).toHaveBeenCalledWith({
        where: { userId: 'user-1', expiresAt: { gt: NOW } },
      })
    })
  })

  describe('findListeningHistory', () => {
    beforeEach(() => {
      prisma.listeningHistory.findMany.mockResolvedValue([] as never)
      prisma.listeningHistory.count.mockResolvedValue(0)
    })

    it('checks that this user exists, reading only its id', async () => {
      prisma.user.findFirst.mockResolvedValue(buildUser() as never)

      await service.findListeningHistory('user-1', {})

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: { id: true },
      })
    })

    it('reads each row with its track and artist username', async () => {
      prisma.user.findFirst.mockResolvedValue(buildUser() as never)

      await service.findListeningHistory('user-1', {})

      expect(prisma.listeningHistory.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: {
            id: true,
            listenedAt: true,
            track: { select: { id: true, title: true, artist: { select: { username: true } } } },
          },
        }),
      )
    })

    it("totals only this user's history", async () => {
      prisma.user.findFirst.mockResolvedValue(buildUser() as never)
      prisma.listeningHistory.count.mockResolvedValue(7)

      const result = await service.findListeningHistory('user-1', {})

      expect(result.total).toBe(7)
      expect(prisma.listeningHistory.count).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
    })
  })
})
