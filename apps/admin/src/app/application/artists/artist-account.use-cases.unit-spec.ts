import { TestBed } from '@angular/core/testing'
import {
  type Artist,
  type ArtistAlbum,
  type ArtistDetail,
  ArtistRepository,
  type ArtistTrack,
  type SetArtistVerificationInput,
} from '@domain/artist'
import { ActionNotAllowedError, type Page, type TakeDownInput } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RestoreArtistUseCase } from './restore-artist.use-case'
import { RevokeArtistSessionsUseCase } from './revoke-artist-sessions.use-case'
import { ToggleArtistVerificationUseCase } from './toggle-artist-verification.use-case'

const restore = vi.fn<(input: TakeDownInput) => Promise<void>>()
const revokeSessions = vi.fn<(input: TakeDownInput) => Promise<number>>()
const setVerification = vi.fn<(input: SetArtistVerificationInput) => Promise<Artist>>()

class StubArtistRepository extends ArtistRepository {
  override list(): Promise<Page<Artist>> {
    throw new Error('not used')
  }

  override getById(): Promise<ArtistDetail> {
    throw new Error('not used')
  }

  override setVerification(input: SetArtistVerificationInput): Promise<Artist> {
    return setVerification(input)
  }

  override setPromotion(): Promise<Artist> {
    throw new Error('not used')
  }

  override deactivate(): Promise<void> {
    throw new Error('not used')
  }

  override restore(input: TakeDownInput): Promise<void> {
    return restore(input)
  }

  override revokeSessions(input: TakeDownInput): Promise<number> {
    return revokeSessions(input)
  }

  override listTracks(): Promise<Page<ArtistTrack>> {
    throw new Error('not used')
  }

  override listAlbums(): Promise<Page<ArtistAlbum>> {
    throw new Error('not used')
  }
}

const ARTIST_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const DEACTIVATED_AT = new Date('2026-09-10T08:00:00.000Z')

function artist(overrides: Partial<Artist> = {}): Artist {
  return {
    id: ARTIST_ID,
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

describe('artist account use cases', () => {
  beforeEach(() => {
    restore.mockReset().mockResolvedValue(undefined)
    revokeSessions.mockReset().mockResolvedValue(0)
    setVerification.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ArtistRepository, useClass: StubArtistRepository }],
    })
  })

  describe('RestoreArtistUseCase', () => {
    it('restores a deactivated account, forwarding the reason', async () => {
      await TestBed.inject(RestoreArtistUseCase).execute({
        artist: artist({ deactivatedAt: DEACTIVATED_AT }),
        reason: 'claim withdrawn',
      })

      expect(restore).toHaveBeenCalledWith({ id: ARTIST_ID, reason: 'claim withdrawn' })
    })

    it('refuses an active account, without calling the API', async () => {
      await expect(
        TestBed.inject(RestoreArtistUseCase).execute({ artist: artist() }),
      ).rejects.toThrow(new ActionNotAllowedError('dj-test is not deactivated.'))
      expect(restore).not.toHaveBeenCalled()
    })
  })

  describe('RevokeArtistSessionsUseCase', () => {
    it('revokes the sessions of an active account and returns how many', async () => {
      revokeSessions.mockResolvedValue(3)

      const revoked = await TestBed.inject(RevokeArtistSessionsUseCase).execute({
        artist: artist(),
        reason: 'leaked password',
      })

      expect(revoked).toBe(3)
      expect(revokeSessions).toHaveBeenCalledWith({ id: ARTIST_ID, reason: 'leaked password' })
    })

    it('refuses a deactivated account, without calling the API', async () => {
      await expect(
        TestBed.inject(RevokeArtistSessionsUseCase).execute({
          artist: artist({ deactivatedAt: DEACTIVATED_AT }),
        }),
      ).rejects.toThrow(
        new ActionNotAllowedError('dj-test is deactivated; sessions were already revoked.'),
      )
      expect(revokeSessions).not.toHaveBeenCalled()
    })
  })

  describe('ToggleArtistVerificationUseCase', () => {
    it('verifies an unverified active account and returns the updated artist', async () => {
      const updated = artist({ verified: true })
      setVerification.mockResolvedValue(updated)

      const result = await TestBed.inject(ToggleArtistVerificationUseCase).execute(artist())

      expect(result).toBe(updated)
      expect(setVerification).toHaveBeenCalledWith({ id: ARTIST_ID, verified: true })
    })

    it('unverifies a verified active account', async () => {
      setVerification.mockResolvedValue(artist())

      await TestBed.inject(ToggleArtistVerificationUseCase).execute(artist({ verified: true }))

      expect(setVerification).toHaveBeenCalledWith({ id: ARTIST_ID, verified: false })
    })

    it('refuses a deactivated account, without calling the API', () => {
      const useCase = TestBed.inject(ToggleArtistVerificationUseCase)

      expect(() => useCase.execute(artist({ deactivatedAt: DEACTIVATED_AT }))).toThrow(
        new ActionNotAllowedError('dj-test is deactivated.'),
      )
      expect(setVerification).not.toHaveBeenCalled()
    })
  })
})
