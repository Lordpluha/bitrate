import { beforeEach, describe, expect, it } from '@jest/globals'
import { DeliveryDestination, DeliveryState } from '@prisma/client'
import { createReleaseDeliveryHarness, ID } from './release-delivery.service.fixtures'

const SPOTIFY = DeliveryDestination.SPOTIFY
const KEY = { releaseId_destination: { releaseId: ID, destination: SPOTIFY } }

describe('ReleaseDeliveryService.recordReceipts', () => {
  let harness: ReturnType<typeof createReleaseDeliveryHarness>

  beforeEach(() => {
    harness = createReleaseDeliveryHarness()
  })

  it('reads the current state of the reported store', async () => {
    harness.prisma.releaseDelivery.findUnique.mockResolvedValue(null)
    await harness.service.recordReceipts(ID, [
      { destination: SPOTIFY, state: DeliveryState.SUBMITTED },
    ])
    expect(harness.prisma.releaseDelivery.findUnique).toHaveBeenCalledWith({
      where: KEY,
      select: { state: true },
    })
  })

  it('stores a first submission with its partner id and message', async () => {
    harness.prisma.releaseDelivery.findUnique.mockResolvedValue(null)
    const applied = await harness.service.recordReceipts(ID, [
      {
        destination: SPOTIFY,
        state: DeliveryState.SUBMITTED,
        externalId: 'ext-1',
        message: 'Queued',
      },
    ])
    const data = { state: DeliveryState.SUBMITTED, externalId: 'ext-1', message: 'Queued' }
    expect(applied).toBe(1)
    expect(harness.prisma.releaseDelivery.upsert).toHaveBeenCalledWith({
      where: KEY,
      create: { releaseId: ID, destination: SPOTIFY, ...data },
      update: data,
    })
  })

  it('stores missing partner id and message as null', async () => {
    harness.prisma.releaseDelivery.findUnique.mockResolvedValue(null)
    await harness.service.recordReceipts(ID, [
      { destination: SPOTIFY, state: DeliveryState.SUBMITTED },
    ])
    expect(harness.prisma.releaseDelivery.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: { state: DeliveryState.SUBMITTED, externalId: null, message: null },
      }),
    )
  })

  it('advances from the stored state', async () => {
    harness.prisma.releaseDelivery.findUnique.mockResolvedValue({
      state: DeliveryState.SUBMITTED,
    } as never)
    const applied = await harness.service.recordReceipts(ID, [
      { destination: SPOTIFY, state: DeliveryState.ACCEPTED },
    ])
    expect(applied).toBe(1)
    expect(harness.prisma.releaseDelivery.upsert).toHaveBeenCalledTimes(1)
  })

  it('ignores a report that skips a step from never sent', async () => {
    harness.prisma.releaseDelivery.findUnique.mockResolvedValue(null)
    const applied = await harness.service.recordReceipts(ID, [
      { destination: SPOTIFY, state: DeliveryState.LIVE },
    ])
    expect(applied).toBe(0)
    expect(harness.prisma.releaseDelivery.upsert).not.toHaveBeenCalled()
  })

  it('ignores a report that goes backwards and counts only applied ones', async () => {
    harness.prisma.releaseDelivery.findUnique
      .mockResolvedValueOnce({ state: DeliveryState.LIVE } as never)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
    const applied = await harness.service.recordReceipts(ID, [
      { destination: SPOTIFY, state: DeliveryState.SUBMITTED },
      { destination: DeliveryDestination.TIDAL, state: DeliveryState.SUBMITTED },
      { destination: DeliveryDestination.DEEZER, state: DeliveryState.SUBMITTED },
    ])
    expect(applied).toBe(2)
    expect(harness.prisma.releaseDelivery.upsert).toHaveBeenCalledTimes(2)
  })

  it('applies nothing for an empty report', async () => {
    await expect(harness.service.recordReceipts(ID, [])).resolves.toBe(0)
  })
})
