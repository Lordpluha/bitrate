import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { DeliveryDestination, DeliveryState } from '@prisma/client'
import { RELEASE_ERRORS } from './errors'
import { DELIVERY_SELECT } from './orm'
import {
  createReleaseDeliveryHarness,
  deliveryRecord,
  ID,
  OWNER,
  REPORTED_AT,
  reportedDelivery,
  UPDATED_AT,
} from './release-delivery.service.fixtures'

const ALL_STORES = Object.values(DeliveryDestination)

describe('ReleaseDeliveryService.delivery', () => {
  let harness: ReturnType<typeof createReleaseDeliveryHarness>

  beforeEach(() => {
    harness = createReleaseDeliveryHarness()
  })

  it('reads only the active release owned by the artist', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(deliveryRecord() as never)
    await harness.service.delivery(OWNER, ID)
    expect(harness.prisma.release.findFirst).toHaveBeenCalledWith({
      where: { id: ID, ownerArtistId: OWNER, deletedAt: null },
      select: DELIVERY_SELECT,
    })
  })

  it('throws not found when the release is not visible to the artist', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(null)
    await expect(harness.service.delivery(OWNER, ID)).rejects.toEqual(
      new NotFoundException(RELEASE_ERRORS.NOT_FOUND),
    )
  })

  it('returns the release summary with a worldwide, unsent plan when nothing is set', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(deliveryRecord() as never)
    const view = await harness.service.delivery(OWNER, ID)
    expect(view).toMatchObject({
      releaseId: ID,
      title: 'Night Drive',
      status: 'DRAFT',
      cover: 'releases/covers/night.png',
      updatedAt: UPDATED_AT,
      partner: { connected: false, name: null },
      territories: { mode: 'WORLDWIDE', countries: [] },
      sent: false,
    })
  })

  it('lists every store as not connected and unplanned while no partner is connected', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(deliveryRecord() as never)
    const view = await harness.service.delivery(OWNER, ID)
    expect(view.destinations).toEqual(
      ALL_STORES.map((destination) => ({
        destination,
        planned: false,
        availability: 'NOT_CONNECTED',
        message: null,
        updatedAt: null,
      })),
    )
  })

  it('marks planned stores and lists selected territories', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(
      deliveryRecord({
        destinations: [{ destination: DeliveryDestination.TIDAL }],
        territories: [{ countryCode: 'DE' }, { countryCode: 'UA' }],
      }) as never,
    )
    const view = await harness.service.delivery(OWNER, ID)
    const planned = view.destinations.filter((item) => item.planned).map((item) => item.destination)
    expect(planned).toEqual([DeliveryDestination.TIDAL])
    expect(view.territories).toEqual({ mode: 'SELECTED', countries: ['DE', 'UA'] })
  })

  it('shows a partner-reported state with its message and time, and reads as sent', async () => {
    harness.prisma.release.findFirst.mockResolvedValue(
      deliveryRecord({
        deliveries: [reportedDelivery(DeliveryDestination.DEEZER, DeliveryState.SUBMITTED)],
      }) as never,
    )
    const view = await harness.service.delivery(OWNER, ID)
    expect(view.sent).toBe(true)
    expect(view.destinations.find((item) => item.destination === 'DEEZER')).toEqual({
      destination: DeliveryDestination.DEEZER,
      planned: false,
      availability: 'PENDING',
      message: 'Live on store',
      updatedAt: REPORTED_AT,
    })
    expect(view.destinations.find((item) => item.destination === 'TIDAL')?.availability).toBe(
      'NOT_CONNECTED',
    )
  })
})

describe('ReleaseDeliveryService.delivery with a connected partner', () => {
  it('names the partner and tells supported stores from unavailable ones', async () => {
    const harness = createReleaseDeliveryHarness(true)
    harness.prisma.release.findFirst.mockResolvedValue(deliveryRecord() as never)
    const view = await harness.service.delivery(OWNER, ID)
    expect(view.partner).toEqual({ connected: true, name: 'Partner' })
    const availability = Object.fromEntries(
      view.destinations.map((item) => [item.destination, item.availability]),
    )
    expect(availability.SPOTIFY).toBe('NOT_SENT')
    expect(availability.APPLE_MUSIC).toBe('UNAVAILABLE')
  })

  it('prefers a reported state over the partner availability', async () => {
    const harness = createReleaseDeliveryHarness(true)
    harness.prisma.release.findFirst.mockResolvedValue(
      deliveryRecord({
        deliveries: [reportedDelivery(DeliveryDestination.SPOTIFY, DeliveryState.FAILED, null)],
      }) as never,
    )
    const view = await harness.service.delivery(OWNER, ID)
    const spotify = view.destinations.find((item) => item.destination === 'SPOTIFY')
    expect(spotify).toMatchObject({ availability: 'FAILED', message: null, updatedAt: REPORTED_AT })
  })
})
