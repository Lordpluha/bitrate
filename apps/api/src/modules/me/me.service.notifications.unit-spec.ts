import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { MeService } from './me.service'

const USER_ID = 'user-1'

describe('MeService notifications and subscription', () => {
  let prisma: PrismaMock
  let service: MeService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new MeService(prisma)
  })

  it('returns a page of the user notifications with total and unread counts', async () => {
    const list = { op: 'list' }
    const totalQuery = { op: 'total' }
    const unreadQuery = { op: 'unread' }
    const rows = [{ id: 'n-1' }]
    prisma.notification.findMany.mockReturnValue(list as never)
    prisma.notification.count
      .mockReturnValueOnce(totalQuery as never)
      .mockReturnValueOnce(unreadQuery as never)
    prisma.$transaction.mockResolvedValue([rows, 12, 3] as never)

    await expect(service.getNotifications(USER_ID, 2, 5)).resolves.toEqual({
      data: rows,
      total: 12,
      unread: 3,
      page: 2,
      limit: 5,
    })
    expect(prisma.$transaction).toHaveBeenCalledWith([list, totalQuery, unreadQuery])
    expect(prisma.notification.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: { createdAt: 'desc' },
      skip: 5,
      take: 5,
    })
    expect(prisma.notification.count).toHaveBeenNthCalledWith(1, { where: { userId: USER_ID } })
    expect(prisma.notification.count).toHaveBeenNthCalledWith(2, {
      where: { userId: USER_ID, readAt: null },
    })
  })

  it('marks one owned notification as read', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 1 })

    await expect(service.readNotification(USER_ID, 'n-1')).resolves.toBeUndefined()
    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { id: 'n-1', userId: USER_ID },
      data: { readAt: expect.any(Date) },
    })
  })

  it('reports a notification the user does not own', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 0 })

    await expect(service.readNotification(USER_ID, 'n-1')).rejects.toThrow(NotFoundException)
  })

  it('marks every unread notification of the user as read', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 4 })

    await service.readAllNotifications(USER_ID)

    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, readAt: null },
      data: { readAt: expect.any(Date) },
    })
  })

  it('returns the latest active subscription', async () => {
    const subscription = { userId: USER_ID, plan: 'PREMIUM', status: 'ACTIVE' }
    prisma.subscription.findFirst.mockResolvedValue(subscription as never)

    await expect(service.getSubscription(USER_ID)).resolves.toBe(subscription)
    expect(prisma.subscription.findFirst).toHaveBeenCalledWith({
      where: { userId: USER_ID, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
  })

  it('falls back to the free plan without an active subscription', async () => {
    prisma.subscription.findFirst.mockResolvedValue(null)

    await expect(service.getSubscription(USER_ID)).resolves.toEqual({
      userId: USER_ID,
      plan: 'FREE',
      status: 'ACTIVE',
    })
  })
})
