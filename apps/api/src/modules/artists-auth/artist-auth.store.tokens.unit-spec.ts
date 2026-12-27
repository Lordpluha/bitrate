import { beforeEach, describe, expect, it } from '@jest/globals'
import type { ArtistsPrivateService } from '@modules/artists/artists.private.service'
import type { ArtistsService } from '@modules/artists/artists.service'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { ArtistAuthStore } from './artist-auth.store'

const EXPIRES_AT = new Date('2030-05-01T12:00:00.000Z')

describe('ArtistAuthStore reset and verification tokens', () => {
  let store: ArtistAuthStore

  beforeEach(() => {
    resetPrismaMock()
    store = new ArtistAuthStore(
      prismaMock,
      mockDeep<ArtistsService>(),
      mockDeep<ArtistsPrivateService>(),
    )
  })

  it('replaces the artist’s earlier password resets with the new token', async () => {
    await store.replacePasswordReset('artist-1', 'reset-token', EXPIRES_AT)

    expect(prismaMock.artistPasswordReset.deleteMany).toHaveBeenCalledWith({
      where: { artistId: 'artist-1' },
    })
    expect(prismaMock.artistPasswordReset.create).toHaveBeenCalledWith({
      data: { artistId: 'artist-1', token: 'reset-token', expiresAt: EXPIRES_AT },
    })
  })

  it('maps a stored password reset to its account and expiry', async () => {
    prismaMock.artistPasswordReset.findUnique.mockResolvedValue({
      artistId: 'artist-1',
      expiresAt: EXPIRES_AT,
    } as never)

    await expect(store.findPasswordReset('reset-token')).resolves.toEqual({
      accountId: 'artist-1',
      expiresAt: EXPIRES_AT,
    })
    expect(prismaMock.artistPasswordReset.findUnique).toHaveBeenCalledWith({
      where: { token: 'reset-token' },
    })
  })

  it('returns null for an unknown password reset token', async () => {
    prismaMock.artistPasswordReset.findUnique.mockResolvedValue(null)

    await expect(store.findPasswordReset('missing')).resolves.toBeNull()
  })

  it('replaces earlier email verifications in one transaction', async () => {
    prismaMock.artistEmailVerification.deleteMany.mockReturnValue('delete-old' as never)
    prismaMock.artistEmailVerification.create.mockReturnValue('create-new' as never)
    prismaMock.$transaction.mockResolvedValue(['done'] as never)

    await expect(
      store.replaceEmailVerification('artist-1', 'verify-token', EXPIRES_AT),
    ).resolves.toEqual(['done'])
    expect(prismaMock.artistEmailVerification.deleteMany).toHaveBeenCalledWith({
      where: { artistId: 'artist-1' },
    })
    expect(prismaMock.artistEmailVerification.create).toHaveBeenCalledWith({
      data: { artistId: 'artist-1', token: 'verify-token', expiresAt: EXPIRES_AT },
    })
    expect(prismaMock.$transaction).toHaveBeenCalledWith(['delete-old', 'create-new'])
  })

  it('maps a stored email verification to its account and expiry', async () => {
    prismaMock.artistEmailVerification.findUnique.mockResolvedValue({
      artistId: 'artist-1',
      expiresAt: EXPIRES_AT,
    } as never)

    await expect(store.findEmailVerification('verify-token')).resolves.toEqual({
      accountId: 'artist-1',
      expiresAt: EXPIRES_AT,
    })
    expect(prismaMock.artistEmailVerification.findUnique).toHaveBeenCalledWith({
      where: { token: 'verify-token' },
    })
  })

  it('returns null for an unknown email verification token', async () => {
    prismaMock.artistEmailVerification.findUnique.mockResolvedValue(null)

    await expect(store.findEmailVerification('missing')).resolves.toBeNull()
  })
})
