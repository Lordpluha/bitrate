import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { MeService } from './me.service'

const USER_ID = 'user-1'

describe('MeService subscription', () => {
  let prisma: PrismaMock
  let service: MeService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new MeService(prisma)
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
