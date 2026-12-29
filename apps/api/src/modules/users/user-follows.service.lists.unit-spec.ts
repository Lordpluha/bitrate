import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { NotificationsProducer } from '@modules/notifications'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildUser } from './__tests__/fixtures/users.fixtures'
import { PUBLIC_USER_SELECT } from './orm'
import { UserFollowsService } from './user-follows.service'

describe('UserFollowsService lists and activity', () => {
  let service: UserFollowsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new UserFollowsService(prisma, {} as NotificationsProducer)
  })
  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('follow lists', () => {
    it('looks up only a live target account', async () => {
      prisma.user.findFirst.mockResolvedValue({ id: 'user-2' } as never)
      prisma.$transaction.mockResolvedValue([[], 0] as never)

      await service.listFollows('followers', 'user-2', 'user-2')

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-2', deletedAt: null },
        select: { id: true },
      })
    })

    it('returns followers with when they followed, counting only live followers', async () => {
      const follower = buildUser({ id: 'user-5' })
      const followedAt = new Date('2026-11-01T00:00:00.000Z')
      prisma.user.findFirst.mockResolvedValue({ id: 'user-2' } as never)
      prisma.$transaction.mockResolvedValue([[{ follower, createdAt: followedAt }], 7] as never)

      const result = await service.listFollows('followers', 'user-2', 'user-2', 1, 20)

      expect(prisma.userFollow.count).toHaveBeenCalledWith({
        where: { followingId: 'user-2', follower: { deletedAt: null } },
      })
      expect(result).toEqual({ data: [{ ...follower, followedAt }], total: 7, page: 1, limit: 20 })
    })

    it('counts only live accounts the user follows', async () => {
      prisma.$transaction.mockResolvedValue([[], 0] as never)

      await service.getFollowing('user-1')

      expect(prisma.userFollow.count).toHaveBeenCalledWith({
        where: { followerId: 'user-1', following: { deletedAt: null } },
      })
    })
  })

  describe('friend activity', () => {
    const listenedAt = new Date('2026-12-20T10:00:00.000Z')

    beforeEach(() => {
      prisma.queryRaw.mockResolvedValue([
        { userId: 'friend-1', trackId: 'track-1', listenedAt },
        { userId: 'friend-2', trackId: 'track-2', listenedAt },
        { userId: 'friend-3', trackId: 'track-3', listenedAt },
      ] as never)
    })

    it('loads the public profiles and public tracks of the listens found', async () => {
      prisma.user.findMany.mockResolvedValue([] as never)
      prisma.track.findMany.mockResolvedValue([] as never)

      await service.getFollowingActivity('me-1')

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { id: { in: ['friend-1', 'friend-2', 'friend-3'] }, deletedAt: null },
        select: PUBLIC_USER_SELECT,
      })
      expect(prisma.track.findMany).toHaveBeenCalledWith({
        where: { id: { in: ['track-1', 'track-2', 'track-3'] }, ...PUBLIC_TRACK_WHERE },
        include: { artist: { select: { id: true, username: true, avatar: true } } },
      })
    })

    it('drops a listen whose person or track is no longer public', async () => {
      const friend1 = { id: 'friend-1', username: 'one' }
      const track1 = { id: 'track-1', title: 'A' }
      prisma.user.findMany.mockResolvedValue([friend1, { id: 'friend-3' }] as never)
      prisma.track.findMany.mockResolvedValue([track1, { id: 'track-2' }] as never)

      const result = await service.getFollowingActivity('me-1')

      expect(result).toEqual([{ user: friend1, track: track1, listenedAt }])
    })

    it('returns nothing when no listen can be shown', async () => {
      prisma.user.findMany.mockResolvedValue([] as never)
      prisma.track.findMany.mockResolvedValue([] as never)

      await expect(service.getFollowingActivity('me-1')).resolves.toEqual([])
    })
  })
})
