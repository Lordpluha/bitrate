import type { AppConfig } from '@common/config'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'
import type { Request, Response } from 'express'
import { TokenService } from './token.service'

/** Cookie scope of a production deployment that shares sessions across subdomains. */
const SHARED_DOMAIN_COOKIE = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: true,
  path: '/',
  domain: '.bitrate.me',
}

describe('TokenService credentials', () => {
  let service: TokenService
  let jwtService: jest.Mocked<JwtService>
  const config = new Map<string, unknown>()

  beforeEach(() => {
    config.set('JWT_ACCESS_EXPIRES_IN', '5m')
    config.set('JWT_REFRESH_EXPIRES_IN', '30d')
    config.set('JWT_SECRET', 'super-secret')
    config.set('cookie', SHARED_DOMAIN_COOKIE)
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed' as never),
      verifyAsync: jest.fn(),
    } as unknown as jest.Mocked<JwtService>
    const configService = {
      getOrThrow: jest.fn((key: string) => config.get(key)),
    } as unknown as ConfigService<AppConfig>
    service = new TokenService(jwtService, configService)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const createResponse = () =>
    ({ cookie: jest.fn(), clearCookie: jest.fn() }) as unknown as jest.Mocked<Response>

  it.each([
    ['access', (id?: string) => service.generateAccessToken('user-1', 'alice', 'user', id)],
    ['refresh', (id?: string) => service.generateRefreshToken('user-1', 'alice', 'user', id)],
  ] as const)('signs a %s token with the session id as jwtid', async (_, sign) => {
    await expect(sign('session-1')).resolves.toBe('signed')

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      { username: 'alice', type: 'user' },
      expect.objectContaining({ subject: 'user-1', jwtid: 'session-1' }),
    )
  })

  it('signs a short-lived 2FA pending token for the user', async () => {
    await expect(service.generateTwoFAPendingToken('user-1')).resolves.toBe('signed')

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      { twofa: true },
      { subject: 'user-1', expiresIn: '10m', secret: 'super-secret' },
    )
  })

  it('clears the saved-account credential with the scope it was written with', () => {
    const res = createResponse()

    service.clearArtistAccountsCookie(res)

    expect(res.clearCookie).toHaveBeenCalledWith('__Host-artist_accounts', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
    })
  })

  it('reads the saved-account credential the browser sent', () => {
    const req = { cookies: { '__Host-artist_accounts': 'opaque' } } as unknown as Request

    expect(service.readArtistAccountsCookie(req)).toBe('opaque')
  })

  it.each([
    ['no cookies were parsed', undefined],
    ['the credential is missing', {}],
    ['the credential is not a string', { '__Host-artist_accounts': ['a', 'b'] }],
  ])('reads no saved-account credential when %s', (_, cookies) => {
    const req = { cookies } as unknown as Request

    expect(service.readArtistAccountsCookie(req)).toBeUndefined()
  })

  it('writes a listener session on the shared cookie domain', () => {
    const res = createResponse()

    service.setAuthCookies(res, 'user', 'at', 'rt')

    expect(res.cookie).toHaveBeenCalledWith('user_access_token', 'at', {
      ...SHARED_DOMAIN_COOKIE,
      maxAge: 300_000,
    })
    expect(res.cookie).toHaveBeenCalledWith('user_refresh_token', 'rt', {
      ...SHARED_DOMAIN_COOKIE,
      maxAge: 2_592_000_000,
    })
  })

  it('leaves staff cookies alone when a listener signs in on the shared domain', () => {
    const res = createResponse()

    service.setAuthCookies(res, 'user', 'at', 'rt')

    const cleared = res.clearCookie.mock.calls.map(([name]) => name)
    expect(cleared).toEqual(['access_token', 'refresh_token'])
  })

  it('hashes a token to its SHA-256 hex digest', () => {
    expect(service.hashToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('expires a refresh session one refresh lifetime from now', () => {
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00.000Z') })

    expect(service.getRefreshTokenExpiresAt()).toEqual(new Date('2026-01-31T00:00:00.000Z'))
  })

  it('verifies a password against its own argon2id hash only', async () => {
    const hash = await service.hashPassword('correct horse')

    expect(hash).toMatch(/^\$argon2id\$/)
    await expect(service.verifyPassword('correct horse', hash)).resolves.toBe(true)
    await expect(service.verifyPassword('wrong horse', hash)).resolves.toBe(false)
  })
})
