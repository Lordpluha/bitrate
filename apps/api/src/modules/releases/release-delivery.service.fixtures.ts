import { DeliveryDestination, DeliveryState, type Prisma, ReleaseStatus } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import type { DistributionAdapter } from './distribution/distribution-adapter'
import type { DELIVERY_SELECT } from './orm'
import { ReleaseDeliveryService } from './release-delivery.service'

export const OWNER = '019a0000-0000-7000-8000-000000000001'
export const ID = '019a0000-0000-7000-8000-000000000002'
export const VERSION = '2026-11-09T10:00:00.000Z'
export const LOCKED = { id: ID, title: 'Locked release' }
export const UPDATED_AT = new Date('2026-11-09T10:00:00.000Z')
export const REPORTED_AT = new Date('2026-11-10T12:00:00.000Z')

export type DeliveryRecordFixture = Prisma.ReleaseGetPayload<{ select: typeof DELIVERY_SELECT }>

/** A delivery record as `DELIVERY_SELECT` returns it, with nothing planned or reported. */
export function deliveryRecord(
  overrides: Partial<DeliveryRecordFixture> = {},
): DeliveryRecordFixture {
  return {
    id: ID,
    title: 'Night Drive',
    status: ReleaseStatus.DRAFT,
    cover: 'releases/covers/night.png',
    updatedAt: UPDATED_AT,
    destinations: [],
    territories: [],
    deliveries: [],
    ...overrides,
  }
}

/** A partner-reported row for one store. */
export function reportedDelivery(
  destination: DeliveryDestination,
  state: DeliveryState = DeliveryState.LIVE,
  message: string | null = 'Live on store',
) {
  return { destination, state, message, updatedAt: REPORTED_AT }
}

/** A connected adapter that supports only Spotify, or the not-connected default. */
export function adapterMock(connected: boolean): DistributionAdapter {
  return {
    partner: connected ? 'Partner' : null,
    isConnected: () => connected,
    supports: (destination) => destination === DeliveryDestination.SPOTIFY,
    submit: () => Promise.resolve([]),
  }
}

/** A delivery service over the shared Prisma mock and a mocked transaction client. */
export function createReleaseDeliveryHarness(connected = false) {
  const tx = mockDeep<Prisma.TransactionClient>()
  resetPrismaMock()
  mockReset(tx)
  prismaMock.$transaction.mockImplementation(async (callback) => {
    if (typeof callback !== 'function') throw new Error('Expected transaction')
    return await callback(tx)
  })
  tx.release.updateManyAndReturn.mockResolvedValue([LOCKED] as never)
  tx.release.findFirstOrThrow.mockResolvedValue(deliveryRecord() as never)
  const service = new ReleaseDeliveryService(prismaMock, adapterMock(connected))
  return { tx, prisma: prismaMock, service }
}
