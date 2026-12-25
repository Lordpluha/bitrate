import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { NotificationsService } from './notifications.service'

describe('NotificationsService social notifications', () => {
  let service: NotificationsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new NotificationsService(prisma)
  })

  describe('notifyFollow', () => {
    beforeEach(() => {
      prisma.userFollow.findUnique.mockResolvedValue({ followerId: 'a' } as never)
      prisma.user.findFirst.mockResolvedValue({ id: 'a', username: 'ana' } as never)
      prisma.notification.findFirst.mockResolvedValue(null)
    })

    it('checks that this exact follow still exists and that the follower is not deleted', async () => {
      await service.notifyFollow({ followerId: 'a', followingId: 'b' })

      expect(prisma.userFollow.findUnique).toHaveBeenCalledWith({
        where: { followerId_followingId: { followerId: 'a', followingId: 'b' } },
        select: { followerId: true },
      })
      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'a', deletedAt: null },
        select: { id: true, username: true },
      })
    })

    it('writes nothing once the follow is gone, even if the follower still exists', async () => {
      prisma.userFollow.findUnique.mockResolvedValue(null)

      await service.notifyFollow({ followerId: 'a', followingId: 'b' })

      expect(prisma.notification.create).not.toHaveBeenCalled()
    })

    it('writes nothing when the follower account was deleted', async () => {
      prisma.user.findFirst.mockResolvedValue(null)

      await service.notifyFollow({ followerId: 'a', followingId: 'b' })

      expect(prisma.notification.create).not.toHaveBeenCalled()
    })
  })

  describe('notifyFriendRequest', () => {
    beforeEach(() => {
      prisma.friendRequest.findFirst.mockResolvedValue({
        receiverId: 'b',
        sender: { id: 'a', username: 'ana' },
      } as never)
      prisma.notification.findFirst.mockResolvedValue(null)
    })

    it('reads only a request between two live accounts', async () => {
      await service.notifyFriendRequest({ requestId: 'r1' })

      expect(prisma.friendRequest.findFirst).toHaveBeenCalledWith({
        where: { id: 'r1', sender: { deletedAt: null }, receiver: { deletedAt: null } },
        select: { receiverId: true, sender: { select: { id: true, username: true } } },
      })
    })

    it('looks for an earlier notification about the same request for the receiver', async () => {
      await service.notifyFriendRequest({ requestId: 'r1' })

      expect(prisma.notification.findFirst).toHaveBeenCalledWith({
        where: {
          userId: 'b',
          type: 'FRIEND_REQUEST',
          payload: { path: ['requestId'], equals: 'r1' },
        },
        select: { id: true },
      })
    })
  })

  describe('notifyFriendAccepted', () => {
    beforeEach(() => {
      prisma.friendship.findUnique.mockResolvedValue({ userAId: 'a' } as never)
      prisma.user.findFirst.mockResolvedValue({ id: 'a', username: 'ana' } as never)
      prisma.notification.findFirst.mockResolvedValue(null)
    })

    it('keeps the smaller id first when the accepter has it', async () => {
      await service.notifyFriendAccepted({ accepterId: 'a', requesterId: 'b' })

      expect(prisma.friendship.findUnique).toHaveBeenCalledWith({
        where: { userAId_userBId: { userAId: 'a', userBId: 'b' } },
        select: { userAId: true },
      })
    })

    it('reads the live accepter and checks for an unread acceptance from them', async () => {
      await service.notifyFriendAccepted({ accepterId: 'a', requesterId: 'b' })

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'a', deletedAt: null },
        select: { id: true, username: true },
      })
      expect(prisma.notification.findFirst).toHaveBeenCalledWith({
        where: {
          userId: 'b',
          type: 'FRIEND_ACCEPTED',
          readAt: null,
          payload: { path: ['actorId'], equals: 'a' },
        },
        select: { id: true },
      })
      expect(prisma.notification.create).toHaveBeenCalledTimes(1)
    })

    it('writes nothing once the friendship is gone, even if the accepter still exists', async () => {
      prisma.friendship.findUnique.mockResolvedValue(null)

      await service.notifyFriendAccepted({ accepterId: 'a', requesterId: 'b' })

      expect(prisma.notification.create).not.toHaveBeenCalled()
    })

    it('writes nothing when the accepter account was deleted', async () => {
      prisma.user.findFirst.mockResolvedValue(null)

      await service.notifyFriendAccepted({ accepterId: 'a', requesterId: 'b' })

      expect(prisma.notification.create).not.toHaveBeenCalled()
    })

    it('does not repeat an acceptance the requester has not read yet', async () => {
      prisma.notification.findFirst.mockResolvedValue({ id: 'n1' } as never)

      await service.notifyFriendAccepted({ accepterId: 'a', requesterId: 'b' })

      expect(prisma.notification.create).not.toHaveBeenCalled()
    })
  })
})
