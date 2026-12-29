import type { AppConfig } from '@common/config'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { OAuthProviderClient } from '@modules/auth-core'
import { ConflictException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { ArtistOAuthService } from './artist-oauth.service'
import type { ArtistsAuthService } from './artists-auth.service'

const profile = { id: 'provider-1', email: 'new@example.com', name: 'New Artist' }
const accepted = { acceptLegal: true, acceptArtistAgreement: true }
const signedIn = { access_token: 'access', refresh_token: 'refresh' }

describe('ArtistOAuthService provider round trip', () => {
  let auth: ReturnType<typeof mockDeep<ArtistsAuthService>>
  let service: ArtistOAuthService

  beforeEach(() => {
    resetPrismaMock()
    auth = mockDeep<ArtistsAuthService>()
    auth.signInVerified.mockResolvedValue(signedIn)
    const config = new ConfigService<AppConfig>({
      API_BASE_URL: 'https://api.example.com',
      OAUTH_GOOGLE_CLIENT_ID: 'google-client',
      OAUTH_FACEBOOK_APP_ID: 'facebook-app',
    })
    service = new ArtistOAuthService(prismaMock, auth, config)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('generates a fresh random CSRF state', () => {
    const state = service.generateState()

    expect(state).toMatch(/^[0-9a-f]{64}$/)
    expect(service.generateState()).not.toBe(state)
  })

  it.each([
    ['google', () => service.getGoogleAuthUrl('state-1'), 'accounts.google.com'],
    ['facebook', () => service.getFacebookAuthUrl('state-1'), 'facebook.com'],
  ])('sends %s back to the artist callback with the state', (provider, authUrl, host) => {
    const url = new URL(authUrl())

    expect(url.hostname).toContain(host)
    expect(url.searchParams.get('state')).toBe('state-1')
    expect(url.searchParams.get('redirect_uri')).toMatch(
      new RegExp(`^https://api\\.example\\.com/.*artists/auth/oauth/${provider}/callback$`),
    )
  })

  it.each<['google' | 'facebook', () => Promise<unknown>]>([
    ['google', () => service.handleGoogleCallback('code-1', accepted, { userAgent: 'Firefox' })],
    [
      'facebook',
      () => service.handleFacebookCallback('code-1', accepted, { userAgent: 'Firefox' }),
    ],
  ])('exchanges a %s code and signs the linked artist in', async (provider, callback) => {
    const exchange = jest
      .spyOn(OAuthProviderClient.prototype, 'exchange')
      .mockResolvedValue(profile)
    const artist = { id: 'artist-1', username: 'new', twoFactorEnabled: false, deletedAt: null }
    prismaMock.artistOAuthAccount.findUnique.mockResolvedValue({ artist } as never)

    await expect(callback()).resolves.toBe(signedIn)
    expect(exchange).toHaveBeenCalledWith(provider, 'code-1', 'artists/auth/oauth')
    expect(prismaMock.artistOAuthAccount.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { provider_providerAccountId: { provider, providerAccountId: 'provider-1' } },
      }),
    )
    expect(auth.signInVerified).toHaveBeenCalledWith(artist, { userAgent: 'Firefox' })
  })

  describe('creating a new artist', () => {
    beforeEach(() => {
      jest.spyOn(OAuthProviderClient.prototype, 'exchange').mockResolvedValue(profile)
      prismaMock.artistOAuthAccount.findUnique.mockResolvedValue(null)
      prismaMock.artist.findFirst.mockResolvedValue(null)
    })

    it('reports a username collision as a conflict the artist can retry', async () => {
      prismaMock.artist.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      )

      await expect(service.handleGoogleCallback('code-1', accepted)).rejects.toBeInstanceOf(
        ConflictException,
      )
      expect(auth.signInVerified).not.toHaveBeenCalled()
    })

    it('rethrows any other database error unchanged', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Foreign key failed', {
        code: 'P2003',
        clientVersion: 'test',
      })
      prismaMock.artist.create.mockRejectedValue(error)

      await expect(service.handleGoogleCallback('code-1', accepted)).rejects.toBe(error)
    })

    it('rethrows a non-Prisma error even when it carries the P2002 code', async () => {
      const error = Object.assign(new Error('driver failure'), { code: 'P2002' })
      prismaMock.artist.create.mockRejectedValue(error)

      await expect(service.handleGoogleCallback('code-1', accepted)).rejects.toBe(error)
    })

    it('signs the created artist in', async () => {
      const artist = { id: 'artist-9', username: 'new', twoFactorEnabled: false }
      prismaMock.artist.create.mockResolvedValue(artist as never)

      await expect(service.handleFacebookCallback('code-1', accepted)).resolves.toBe(signedIn)
      expect(auth.signInVerified).toHaveBeenCalledWith(artist, {})
    })
  })
})
