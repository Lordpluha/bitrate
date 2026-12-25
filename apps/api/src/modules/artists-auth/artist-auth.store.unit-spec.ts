import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ArtistsPrivateService } from '@modules/artists/artists.private.service'
import type { ArtistsService } from '@modules/artists/artists.service'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { ArtistAuthStore } from './artist-auth.store'

const NOW = new Date('2030-05-01T12:00:00.000Z')

describe('ArtistAuthStore accounts and sessions', () => {
  let artistsPrivate: ReturnType<typeof mockDeep<ArtistsPrivateService>>
  let store: ArtistAuthStore

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW)
    resetPrismaMock()
    artistsPrivate = mockDeep<ArtistsPrivateService>()
    store = new ArtistAuthStore(prismaMock, mockDeep<ArtistsService>(), artistsPrivate)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('loads the private artist record for a two-factor login', async () => {
    const artist = { id: 'artist-1', password: 'hash' }
    artistsPrivate.findById.mockResolvedValue(artist as never)

    await expect(store.findForTwoFactorLogin('artist-1')).resolves.toBe(artist)
    expect(artistsPrivate.findById).toHaveBeenCalledWith('artist-1')
  })

  it('clears the failed-login counter and lockout of that artist only', async () => {
    const updated = { id: 'artist-1' }
    prismaMock.artist.update.mockResolvedValue(updated as never)

    await expect(store.resetFailedLogins('artist-1')).resolves.toBe(updated)
    expect(prismaMock.artist.update).toHaveBeenCalledWith({
      where: { id: 'artist-1' },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    })
  })

  it('rotates only the session holding the presented refresh token', async () => {
    prismaMock.artistSession.updateMany.mockResolvedValue({ count: 1 })
    const next = {
      access_token: 'access-hash',
      refresh_token: 'refresh-hash',
      expiresAt: new Date('2030-06-01T00:00:00.000Z'),
    }

    await expect(
      store.rotateSession('artist-1', 'old-refresh-hash', next, { userAgent: 'Firefox' }),
    ).resolves.toEqual({ count: 1 })
    expect(prismaMock.artistSession.updateMany).toHaveBeenCalledWith({
      where: { artistId: 'artist-1', refresh_token: 'old-refresh-hash' },
      data: { ...next, lastUsedAt: NOW, userAgent: 'Firefox' },
    })
  })

  it('applies a password reset as one transaction that also ends every session', async () => {
    prismaMock.artist.update.mockReturnValue('update-artist' as never)
    prismaMock.artistPasswordReset.delete.mockReturnValue('delete-reset' as never)
    prismaMock.artistSession.deleteMany.mockReturnValue('delete-sessions' as never)
    prismaMock.$transaction.mockResolvedValue(['done'] as never)

    await expect(store.applyPasswordReset('artist-1', 'reset-token', 'new-hash')).resolves.toEqual([
      'done',
    ])
    expect(prismaMock.artist.update).toHaveBeenCalledWith({
      where: { id: 'artist-1' },
      data: { password: 'new-hash', failedLoginAttempts: 0, lockedUntil: null },
    })
    expect(prismaMock.artistPasswordReset.delete).toHaveBeenCalledWith({
      where: { token: 'reset-token' },
    })
    expect(prismaMock.artistSession.deleteMany).toHaveBeenCalledWith({
      where: { artistId: 'artist-1' },
    })
    expect(prismaMock.$transaction).toHaveBeenCalledWith([
      'update-artist',
      'delete-reset',
      'delete-sessions',
    ])
  })
})
