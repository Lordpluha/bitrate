import { describe, expect, it } from '@jest/globals'
import { DeliveryDestination } from '@prisma/client'
import { NotConnectedDistributionAdapter } from './distribution-adapter'

describe('NotConnectedDistributionAdapter', () => {
  const adapter = new NotConnectedDistributionAdapter()

  it('names no partner and reports itself as not connected', () => {
    expect(adapter.partner).toBeNull()
    expect(adapter.isConnected()).toBe(false)
  })

  it('supports no store', () => {
    for (const destination of Object.values(DeliveryDestination)) {
      expect(adapter.supports(destination)).toBe(false)
    }
  })

  it('sends nothing and resolves with no receipts', async () => {
    await expect(
      adapter.submit({
        releaseId: 'release-1',
        destinations: Object.values(DeliveryDestination),
        territories: [],
      }),
    ).resolves.toEqual([])
  })
})
