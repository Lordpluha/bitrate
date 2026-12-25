import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { NotificationsProducer } from '@modules/notifications'
import { BadRequestException, Logger } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { UserFollowsService } from './user-follows.service'

describe('UserFollowsService following and unfollowing', () => {
  let service: UserFollowsService
  let prisma: PrismaMock
  let producer: jest.Mocked<NotificationsProducer>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    producer = {
      followed: jest.fn(async () => undefined),
    } as unknown as jest.Mocked<NotificationsProducer>
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    service = new UserFollowsService(prisma, producer)
  })
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('rejects following yourself before looking anything up', async () => {
    await expect(service.followUser('a', 'a')).rejects.toBeInstanceOf(BadRequestException)
    expect(prisma.user.findFirst).not.toHaveBeenCalled()
    expect(prisma.userFollow.createMany).not.toHaveBeenCalled()
  })

  it('warns when the follow notification cannot be queued', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'b' } as never)
    prisma.userFollow.createMany.mockResolvedValue({ count: 1 })
    producer.followed.mockRejectedValue(new Error('redis down'))

    await service.followUser('a', 'b')

    expect(Logger.prototype.warn).toHaveBeenCalledWith(
      'Could not queue the follow notification: redis down',
    )
  })

  it('removes only the follow between the two people', async () => {
    await service.unfollowUser('a', 'b')

    expect(prisma.userFollow.deleteMany).toHaveBeenCalledWith({
      where: { followerId: 'a', followingId: 'b' },
    })
  })
})
