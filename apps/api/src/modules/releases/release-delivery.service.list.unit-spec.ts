import { beforeEach, describe, expect, it } from '@jest/globals'
import { DeliveryDestination } from '@prisma/client'
import { DELIVERY_SELECT } from './orm'
import {
  createReleaseDeliveryHarness,
  deliveryRecord,
  OWNER,
  reportedDelivery,
} from './release-delivery.service.fixtures'

describe('ReleaseDeliveryService.listForArtist', () => {
  let harness: ReturnType<typeof createReleaseDeliveryHarness>

  beforeEach(() => {
    harness = createReleaseDeliveryHarness()
    harness.prisma.release.findMany.mockResolvedValue([
      deliveryRecord({ id: 'r1' }),
      deliveryRecord({ id: 'r2', deliveries: [reportedDelivery(DeliveryDestination.TIDAL)] }),
    ] as never)
    harness.prisma.release.count.mockResolvedValue(7)
  })

  it('reads one page of active owned releases, newest first', async () => {
    await harness.service.listForArtist(OWNER, { page: 2, limit: 5 })
    const where = { ownerArtistId: OWNER, deletedAt: null }
    expect(harness.prisma.release.findMany).toHaveBeenCalledWith({
      where,
      select: DELIVERY_SELECT,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: 5,
      take: 5,
    })
    expect(harness.prisma.release.count).toHaveBeenCalledWith({ where })
  })

  it('returns the delivery view of each release with the total and page', async () => {
    const result = await harness.service.listForArtist(OWNER, { page: 2, limit: 5 })
    expect(result.total).toBe(7)
    expect(result.page).toBe(2)
    expect(result.limit).toBe(5)
    expect(result.data.map((item) => [item.releaseId, item.sent])).toEqual([
      ['r1', false],
      ['r2', true],
    ])
  })
})
