import { describe, expect, it } from '@jest/globals'
import { DETAIL_SELECT, REVIEW_SELECT, ROW_SELECT } from './admin-release.select'

describe('DETAIL_SELECT', () => {
  it('extends the queue row with the release metadata and rights confirmations', () => {
    expect(DETAIL_SELECT).toMatchObject({
      ...ROW_SELECT,
      upc: true,
      scheduledAt: true,
      masterOwnerType: true,
      masterOwnerName: true,
      writersConfirmedAt: true,
      accuracyConfirmedAt: true,
    })
  })

  it('loads only live track drafts in tracklist order with their audio', () => {
    expect(DETAIL_SELECT.trackDrafts).toEqual({
      where: { deletedAt: null },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        title: true,
        duration: true,
        isrc: true,
        audioKey: true,
        audioFileName: true,
      },
    })
  })

  it('loads contributors alphabetically with their roles', () => {
    expect(DETAIL_SELECT.contributors).toEqual({
      orderBy: [{ displayName: 'asc' }, { id: 'asc' }],
      select: { id: true, displayName: true, roles: true },
    })
  })

  it('loads every royalty split share', () => {
    expect(DETAIL_SELECT.splits).toEqual({
      select: { contributorId: true, rightType: true, shareBasisPoints: true },
    })
  })

  it('loads territories by country code and the chosen destinations', () => {
    expect(DETAIL_SELECT.territories).toEqual({
      select: { countryCode: true },
      orderBy: { countryCode: 'asc' },
    })
    expect(DETAIL_SELECT.destinations).toEqual({ select: { destination: true } })
  })

  it('loads the latest twenty review decisions, newest first', () => {
    expect(DETAIL_SELECT.reviews).toEqual({
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: REVIEW_SELECT,
    })
  })
})
