import { describe, expect, it } from 'vitest'
import type { Artist } from './artist'
import {
  canChangePromotion,
  canChangeVerification,
  canDeactivateArtist,
  canRestoreArtist,
  canRevokeArtistSessions,
} from './artist-policy'

function artist(deactivatedAt: Date | null): Artist {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    username: 'dj-test',
    email: 'dj@example.com',
    verified: false,
    promotionEnabled: false,
    monthlyListeners: 0,
    country: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    deactivatedAt,
  }
}

const ACTIVE = artist(null)
const DEACTIVATED = artist(new Date('2026-09-10T08:00:00.000Z'))

describe('artist policy', () => {
  describe('canDeactivateArtist', () => {
    it('allows an active artist', () => {
      expect(canDeactivateArtist(ACTIVE)).toEqual({ allowed: true })
    })

    it('refuses a deactivated artist, saying why', () => {
      expect(canDeactivateArtist(DEACTIVATED)).toEqual({
        allowed: false,
        reason: 'dj-test is already deactivated.',
      })
    })
  })

  describe('canRestoreArtist', () => {
    it('allows a deactivated artist', () => {
      expect(canRestoreArtist(DEACTIVATED)).toEqual({ allowed: true })
    })

    it('refuses an active artist, saying why', () => {
      expect(canRestoreArtist(ACTIVE)).toEqual({
        allowed: false,
        reason: 'dj-test is not deactivated.',
      })
    })
  })

  describe('canRevokeArtistSessions', () => {
    it('allows an active artist', () => {
      expect(canRevokeArtistSessions(ACTIVE)).toEqual({ allowed: true })
    })

    it('refuses a deactivated artist, saying why', () => {
      expect(canRevokeArtistSessions(DEACTIVATED)).toEqual({
        allowed: false,
        reason: 'dj-test is deactivated; sessions were already revoked.',
      })
    })
  })

  describe('canChangeVerification', () => {
    it('allows an active artist', () => {
      expect(canChangeVerification(ACTIVE)).toEqual({ allowed: true })
    })

    it('refuses a deactivated artist, saying why', () => {
      expect(canChangeVerification(DEACTIVATED)).toEqual({
        allowed: false,
        reason: 'dj-test is deactivated.',
      })
    })
  })

  describe('canChangePromotion', () => {
    it('allows an active artist', () => {
      expect(canChangePromotion(ACTIVE)).toEqual({ allowed: true })
    })

    it('refuses a deactivated artist, saying why', () => {
      expect(canChangePromotion(DEACTIVATED)).toEqual({
        allowed: false,
        reason: 'dj-test is deactivated.',
      })
    })
  })
})
