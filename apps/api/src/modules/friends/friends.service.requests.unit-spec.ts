import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { NotificationsProducer } from '@modules/notifications'
import { PUBLIC_USER_SELECT } from '@modules/users/orm'
import { Logger, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { mockTransaction, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { FRIEND_ERRORS } from './errors/friend.errors'
import { FriendsService } from './friends.service'

const ME = 'b0000000-0000-7000-8000-000000000002'
const ANA = 'a0000000-0000-7000-8000-000000000001'
const NOW = new Date('2026-10-19T12:00:00.000Z')
const ana = {
  avatar: null,
  createdAt: NOW,
  description: null,
  id: ANA,
  updatedAt: NOW,
  username: 'ana',
}

describe('FriendsService requests', () => {
  let service: FriendsService
  let prisma: PrismaMock
  let producer: jest.Mocked<NotificationsProducer>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    mockTransaction(prisma)
    producer = {
      friendAccepted: jest.fn(async () => undefined),
      friendRequested: jest.fn(async () => undefined),
    } as unknown as jest.Mocked<NotificationsProducer>
    service = new FriendsService(prisma, producer)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('removes a friendship stored with the caller as the smaller id', async () => {
    await service.removeFriend(ANA, ME)

    expect(prisma.friendship.deleteMany).toHaveBeenCalledWith({
      where: { userAId: ANA, userBId: ME },
    })
  })

  it('declines a request addressed to the caller', async () => {
    prisma.friendRequest.deleteMany.mockResolvedValue({ count: 1 })

    await expect(service.decline(ME, 'r1')).resolves.toBeUndefined()
  })

  it('rejects cancelling a request the caller did not send', async () => {
    prisma.friendRequest.deleteMany.mockResolvedValue({ count: 0 })

    await expect(service.cancel(ME, 'r1')).rejects.toEqual(
      new NotFoundException(FRIEND_ERRORS.REQUEST_NOT_FOUND),
    )
  })

  describe('listRequests', () => {
    it('loads the newest incoming requests with public sender profiles', async () => {
      prisma.friendRequest.findMany.mockResolvedValue([] as never)

      await service.listRequests(ME, 'incoming')

      expect(prisma.friendRequest.findMany).toHaveBeenCalledTimes(1)
      expect(prisma.friendRequest.findMany).toHaveBeenCalledWith({
        where: { receiverId: ME, sender: { deletedAt: null } },
        orderBy: { createdAt: 'desc' },
        take: 500,
        select: { createdAt: true, id: true, sender: { select: PUBLIC_USER_SELECT } },
      })
    })

    it('lists outgoing requests with their receivers', async () => {
      prisma.friendRequest.findMany.mockResolvedValue([
        { createdAt: NOW, id: 'r1', receiver: ana },
      ] as never)

      await expect(service.listRequests(ME, 'outgoing')).resolves.toEqual([
        { createdAt: NOW, id: 'r1', user: ana },
      ])
      expect(prisma.friendRequest.findMany).toHaveBeenCalledTimes(1)
      expect(prisma.friendRequest.findMany).toHaveBeenCalledWith({
        where: { senderId: ME, receiver: { deletedAt: null } },
        orderBy: { createdAt: 'desc' },
        take: 500,
        select: { createdAt: true, id: true, receiver: { select: PUBLIC_USER_SELECT } },
      })
    })
  })

  describe('sendRequest', () => {
    const p2002 = () =>
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        clientVersion: 'test',
        code: 'P2002',
      })

    beforeEach(() => {
      prisma.user.findFirst.mockResolvedValue({ id: ANA } as never)
      prisma.friendship.findUnique.mockResolvedValue(null)
      prisma.friendRequest.findUnique.mockResolvedValue(null)
    })

    it('looks up their request and the caller pending one by both directions', async () => {
      prisma.friendRequest.create.mockResolvedValue({ createdAt: NOW, id: 'r-new' } as never)

      await service.sendRequest(ME, ANA)

      expect(prisma.friendRequest.findUnique).toHaveBeenCalledWith({
        where: { senderId_receiverId: { senderId: ANA, receiverId: ME } },
        select: { id: true },
      })
      expect(prisma.friendRequest.findUnique).toHaveBeenCalledWith({
        where: { senderId_receiverId: { senderId: ME, receiverId: ANA } },
        select: { createdAt: true, id: true },
      })
    })

    it('rethrows a failure that is not a duplicate request', async () => {
      const failure = new Error('db down')
      prisma.friendRequest.create.mockRejectedValue(failure)

      await expect(service.sendRequest(ME, ANA)).rejects.toBe(failure)
      expect(prisma.friendRequest.findUnique).toHaveBeenCalledTimes(2)
    })

    it('rethrows the duplicate error when the concurrent request is gone again', async () => {
      const duplicate = p2002()
      prisma.friendRequest.create.mockRejectedValue(duplicate)

      await expect(service.sendRequest(ME, ANA)).rejects.toBe(duplicate)
      expect(prisma.friendRequest.findUnique).toHaveBeenCalledTimes(3)
    })

    it('logs a warning when the notification cannot be queued', async () => {
      const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
      prisma.friendRequest.create.mockResolvedValue({ createdAt: NOW, id: 'r-new' } as never)
      producer.friendRequested.mockRejectedValue(new Error('redis down'))

      await expect(service.sendRequest(ME, ANA)).resolves.toMatchObject({ status: 'pending' })
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('redis down'))
    })
  })
})
