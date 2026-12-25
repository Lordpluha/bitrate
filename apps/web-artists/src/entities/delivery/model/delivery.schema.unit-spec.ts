import { createI18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import {
  availabilityLabels,
  distributionPageSchema,
  plannedSummary,
  type ReleaseDelivery,
  releaseDeliverySchema,
  territorySummary,
} from './delivery.schema'

const i18n = createI18n({ locale: 'en' })

const delivery: ReleaseDelivery = {
  releaseId: '019a0000-0000-7000-8000-000000000400',
  title: 'Golden Wind',
  status: 'READY',
  cover: null,
  updatedAt: '2026-10-05T14:50:31+02:00',
  partner: { connected: true, name: 'Partner' },
  territories: { mode: 'SELECTED', countries: ['DE', 'FR'] },
  destinations: [
    {
      destination: 'SPOTIFY',
      planned: true,
      availability: 'LIVE',
      message: null,
      updatedAt: '2026-10-06T09:00:00+02:00',
    },
    {
      destination: 'DEEZER',
      planned: false,
      availability: 'NOT_SENT',
      message: null,
      updatedAt: null,
    },
    {
      destination: 'TIDAL',
      planned: true,
      availability: 'PENDING',
      message: 'Queued',
      updatedAt: null,
    },
  ],
  sent: true,
}

describe('availabilityLabels', () => {
  it('names a catalog key for every availability', () => {
    expect(availabilityLabels.LIVE).toBe('delivery.availability.live')
    expect(Object.keys(availabilityLabels)).toHaveLength(7)
  })
})

describe('releaseDeliverySchema', () => {
  it('keeps every field of a delivery with offset timestamps', () => {
    expect(releaseDeliverySchema.parse(delivery)).toEqual(delivery)
  })

  it('accepts worldwide territories', () => {
    const worldwide = {
      ...delivery,
      territories: { mode: 'WORLDWIDE', countries: [] },
    }
    expect(releaseDeliverySchema.safeParse(worldwide).success).toBe(true)
  })

  it('rejects a country code that is not two letters', () => {
    const territories = { mode: 'SELECTED', countries: ['DEU'] }
    expect(
      releaseDeliverySchema.safeParse({ ...delivery, territories }).success,
    ).toBe(false)
  })
})

describe('distributionPageSchema', () => {
  it('keeps the page and its deliveries', () => {
    const page = { data: [delivery], total: 1, page: 1, limit: 20 }
    expect(distributionPageSchema.parse(page)).toEqual(page)
  })
})

describe('plannedSummary', () => {
  it('lists only the planned stores by name', () => {
    expect(plannedSummary(delivery, i18n)).toBe('Spotify, TIDAL')
  })

  it('says no stores are planned when none is', () => {
    const destinations = delivery.destinations.map((item) => ({
      ...item,
      planned: false,
    }))
    expect(plannedSummary({ ...delivery, destinations }, i18n)).toBe(
      'No stores planned',
    )
  })
})

describe('territorySummary', () => {
  it('says worldwide for worldwide delivery', () => {
    const territories = { mode: 'WORLDWIDE' as const, countries: [] }
    expect(territorySummary({ ...delivery, territories }, i18n)).toBe(
      'Worldwide',
    )
  })

  it('counts the selected countries', () => {
    expect(territorySummary(delivery, i18n)).toBe('2 countries')
  })
})
