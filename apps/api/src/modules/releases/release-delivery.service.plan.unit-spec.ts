import { beforeEach, describe, expect, it } from '@jest/globals'
import { DeliveryDestination, ReleaseStatus } from '@prisma/client'
import type { UpdateDeliveryPlanDto } from './dtos/release-delivery.dto'
import { DELIVERY_SELECT } from './orm'
import {
  createReleaseDeliveryHarness,
  deliveryRecord,
  ID,
  LOCKED,
  OWNER,
  VERSION,
} from './release-delivery.service.fixtures'

function plan(overrides: Partial<UpdateDeliveryPlanDto> = {}): UpdateDeliveryPlanDto {
  return {
    destinations: [],
    territories: { mode: 'WORLDWIDE' },
    expectedUpdatedAt: VERSION,
    ...overrides,
  }
}

describe('ReleaseDeliveryService.updatePlan', () => {
  let harness: ReturnType<typeof createReleaseDeliveryHarness>

  beforeEach(() => {
    harness = createReleaseDeliveryHarness()
  })

  it('locks the owned release as a draft or approved release at the read version', async () => {
    await harness.service.updatePlan(OWNER, ID, plan())
    expect(harness.tx.release.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: ID,
          ownerArtistId: OWNER,
          status: { in: [ReleaseStatus.DRAFT, ReleaseStatus.READY] },
          updatedAt: new Date(VERSION),
        }),
      }),
    )
  })

  it('replaces the planned stores of this release only', async () => {
    const destinations = [DeliveryDestination.SPOTIFY, DeliveryDestination.TIDAL]
    await harness.service.updatePlan(OWNER, ID, plan({ destinations }))
    expect(harness.tx.releaseDestination.deleteMany).toHaveBeenCalledWith({
      where: { releaseId: ID },
    })
    expect(harness.tx.releaseDestination.createMany).toHaveBeenCalledWith({
      data: [
        { releaseId: ID, destination: DeliveryDestination.SPOTIFY },
        { releaseId: ID, destination: DeliveryDestination.TIDAL },
      ],
    })
  })

  it('clears the stores without creating any for an empty plan', async () => {
    await harness.service.updatePlan(OWNER, ID, plan())
    expect(harness.tx.releaseDestination.deleteMany).toHaveBeenCalledWith({
      where: { releaseId: ID },
    })
    expect(harness.tx.releaseDestination.createMany).not.toHaveBeenCalled()
  })

  it('replaces the territories with the selected countries', async () => {
    await harness.service.updatePlan(
      OWNER,
      ID,
      plan({ territories: { mode: 'SELECTED', countries: ['DE', 'UA'] } }),
    )
    expect(harness.tx.releaseTerritory.deleteMany).toHaveBeenCalledWith({
      where: { releaseId: ID },
    })
    expect(harness.tx.releaseTerritory.createMany).toHaveBeenCalledWith({
      data: [
        { releaseId: ID, countryCode: 'DE' },
        { releaseId: ID, countryCode: 'UA' },
      ],
    })
  })

  it('stores no territory rows for a worldwide plan', async () => {
    await harness.service.updatePlan(OWNER, ID, plan())
    expect(harness.tx.releaseTerritory.deleteMany).toHaveBeenCalledWith({
      where: { releaseId: ID },
    })
    expect(harness.tx.releaseTerritory.createMany).not.toHaveBeenCalled()
  })

  it('returns the locked release and the delivery view re-read inside the transaction', async () => {
    harness.tx.release.findFirstOrThrow.mockResolvedValue(
      deliveryRecord({ destinations: [{ destination: DeliveryDestination.DEEZER }] }) as never,
    )
    const result = await harness.service.updatePlan(OWNER, ID, plan())
    expect(harness.tx.release.findFirstOrThrow).toHaveBeenCalledWith({
      where: { id: ID },
      select: DELIVERY_SELECT,
    })
    expect(result.release).toEqual(LOCKED)
    expect(result.delivery.releaseId).toBe(ID)
    const planned = result.delivery.destinations.filter((item) => item.planned)
    expect(planned.map((item) => item.destination)).toEqual([DeliveryDestination.DEEZER])
  })
})
