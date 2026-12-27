import { describe, expect, it } from 'vitest'
import { type Artist, isArtistActive, nextPromotion, nextVerification } from './artist'

function artist(overrides: Partial<Artist> = {}): Artist {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    username: 'dj-test',
    email: 'dj@example.com',
    verified: false,
    promotionEnabled: false,
    monthlyListeners: 0,
    country: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    deactivatedAt: null,
    ...overrides,
  }
}

describe('isArtistActive', () => {
  it('is true until the account is deactivated', () => {
    expect(isArtistActive(artist())).toBe(true)
    expect(isArtistActive(artist({ deactivatedAt: new Date('2026-09-10T08:00:00.000Z') }))).toBe(
      false,
    )
  })
})

describe('nextVerification', () => {
  it('verifies an unverified artist', () => {
    expect(nextVerification(artist({ verified: false }))).toBe(true)
  })

  it('unverifies a verified artist', () => {
    expect(nextVerification(artist({ verified: true }))).toBe(false)
  })
})

describe('nextPromotion', () => {
  it('switches promotion on for an artist without it', () => {
    expect(nextPromotion(artist({ promotionEnabled: false }))).toBe(true)
  })

  it('switches promotion off for an artist with it', () => {
    expect(nextPromotion(artist({ promotionEnabled: true }))).toBe(false)
  })
})
