import type { LoginResult } from '@common/auth.types'
import type { AppConfig } from '@common/config'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type OAuthProfile, OAuthProviderClient } from '@modules/auth-core'
import { ConflictException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { OAuthService } from './oauth.service'
import type { UserAuthService } from './user-auth.service'

const CONFIG: Partial<Record<keyof AppConfig, string>> = {
  API_BASE_URL: 'https://api.example.com',
  OAUTH_GOOGLE_CLIENT_ID: 'google-id',
  OAUTH_FACEBOOK_APP_ID: 'fb-id',
}

const config = {
  get: (key: keyof AppConfig) => CONFIG[key],
} as unknown as ConfigService<AppConfig>

const PROFILE: OAuthProfile = { id: 'provider-1', email: 'new@example.com', name: 'New' }
const SESSION: LoginResult = { access_token: 'access', refresh_token: 'refresh' }

describe('OAuthService provider round trip', () => {
  let service: OAuthService
  let auth: DeepMockProxy<UserAuthService>
  let exchange: jest.SpiedFunction<OAuthProviderClient['exchange']>

  beforeEach(() => {
    resetPrismaMock()
    auth = mockDeep<UserAuthService>()
    auth.signInVerified.mockResolvedValue(SESSION)
    exchange = jest.spyOn(OAuthProviderClient.prototype, 'exchange').mockResolvedValue(PROFILE)
    service = new OAuthService(prismaMock, auth, config)
  })

  afterEach(() => {
    exchange.mockRestore()
  })

  it('generates a fresh random CSRF state each time', () => {
    const first = service.generateState()

    expect(first).toMatch(/^[0-9a-f]{64}$/)
    expect(service.generateState()).not.toBe(first)
  })

  it.each([
    ['google', () => service.getGoogleAuthUrl('state-1'), 'https://accounts.google.com/'],
    ['facebook', () => service.getFacebookAuthUrl('state-1'), 'https://www.facebook.com/'],
  ] as const)('sends %s consent back to the listener callback', (provider, authUrl, origin) => {
    const url = authUrl()

    expect(url.startsWith(origin)).toBe(true)
    const params = new URL(url).searchParams
    expect(params.get('redirect_uri')).toBe(
      `https://api.example.com/api/v1/auth/oauth/${provider}/callback`,
    )
    expect(params.get('state')).toBe('state-1')
  })

  it.each([
    ['google', () => service.handleGoogleCallback('code-1', { acceptLegal: true })],
    ['facebook', () => service.handleFacebookCallback('code-1', { acceptLegal: true })],
  ] as const)('signs in the account linked to the %s identity', async (provider, callback) => {
    prismaMock.userOAuthAccount.findUnique.mockResolvedValue({
      user: { id: 'user-1', username: 'u', twoFactorEnabled: false, deletedAt: null },
    } as never)

    await expect(callback()).resolves.toEqual(SESSION)

    expect(exchange).toHaveBeenCalledWith(provider, 'code-1', 'auth/oauth')
    expect(prismaMock.userOAuthAccount.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { provider_providerAccountId: { provider, providerAccountId: 'provider-1' } },
      }),
    )
    expect(auth.signInVerified).toHaveBeenCalledWith(expect.objectContaining({ id: 'user-1' }))
  })

  describe('creating a new account', () => {
    const create = () => service.handleGoogleCallback('code-1', { acceptLegal: true })

    beforeEach(() => {
      prismaMock.userOAuthAccount.findUnique.mockResolvedValue(null)
      prismaMock.user.findFirst.mockResolvedValue(null)
    })

    const prismaError = (code: string) =>
      new Prisma.PrismaClientKnownRequestError('failed', { code, clientVersion: 'test' })

    it('answers 409 when the generated username is already taken', async () => {
      prismaMock.user.create.mockRejectedValue(prismaError('P2002'))

      await expect(create()).rejects.toBeInstanceOf(ConflictException)
      expect(auth.signInVerified).not.toHaveBeenCalled()
    })

    it('passes any other database failure through unchanged', async () => {
      const failure = prismaError('P2003')
      prismaMock.user.create.mockRejectedValue(failure)

      await expect(create()).rejects.toBe(failure)
      expect(auth.signInVerified).not.toHaveBeenCalled()
    })

    it('passes a non-Prisma failure through even if it carries the same code', async () => {
      const failure = Object.assign(new Error('boom'), { code: 'P2002' })
      prismaMock.user.create.mockRejectedValue(failure)

      await expect(create()).rejects.toBe(failure)
    })
  })
})
