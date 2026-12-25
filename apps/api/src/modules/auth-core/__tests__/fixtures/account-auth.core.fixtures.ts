import { jest } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import { UnauthorizedException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { AccountAuthCore } from '../../account-auth.core'
import type { AccountAuthStore, AuthCredentials } from '../../account-auth.types'

/** The device a test session records; the core passes it through untouched. */
export type TestClient = { userAgent: string }

export const CLIENT: TestClient = { userAgent: 'jest' }

/** A verified account with no failed attempts and no lock. */
export const buildCredentials = (overrides: Partial<AuthCredentials> = {}): AuthCredentials => ({
  id: 'account-1',
  username: 'listener',
  email: 'listener@example.com',
  password: 'hashed-password',
  emailVerifiedAt: new Date('2026-01-01T00:00:00Z'),
  failedLoginAttempts: 0,
  lockedUntil: null,
  twoFactorEnabled: false,
  locale: 'en',
  ...overrides,
})

const makeStore = () =>
  ({
    findByEmail: jest.fn(),
    findForTwoFactorLogin: jest.fn(),
    findForSession: jest.fn(),
    resetFailedLogins: jest.fn(async () => undefined),
    incrementFailedLogins: jest.fn(async () => undefined),
    setLockedUntil: jest.fn(async () => undefined),
    createSession: jest.fn(async () => undefined),
    rotateSession: jest.fn(async () => ({ count: 1 })),
    deleteSession: jest.fn(async () => undefined),
    replacePasswordReset: jest.fn(async () => undefined),
    findPasswordReset: jest.fn(),
    applyPasswordReset: jest.fn(async () => undefined),
    replaceEmailVerification: jest.fn(async () => undefined),
    findEmailVerification: jest.fn(),
    markEmailVerified: jest.fn(async () => undefined),
  }) as unknown as jest.Mocked<AccountAuthStore<AuthCredentials, TestClient>>

const makeToken = () =>
  ({
    generateAccessToken: jest.fn(async () => 'access'),
    generateRefreshToken: jest.fn(async () => 'refresh'),
    generateTwoFAPendingToken: jest.fn(async () => 'pending'),
    getRefreshTokenExpiresAt: jest.fn(() => new Date('2027-01-01T00:00:00Z')),
    hashPassword: jest.fn(async (value: string) => `hashed:${value}`),
    hashToken: jest.fn((value: string) => `hash:${value}`),
    verifyPassword: jest.fn(async () => true),
  }) as unknown as jest.Mocked<TokenService>

const makeJwt = () => ({ verifyAsync: jest.fn() }) as unknown as jest.Mocked<JwtService>

/** A core over fresh mocks, with the mocks exposed for arrangement and assertions. */
export const buildCore = () => {
  const store = makeStore()
  const token = makeToken()
  const jwt = makeJwt()
  const core = new AccountAuthCore<AuthCredentials, TestClient>(store, token, jwt, {
    audience: 'user',
    twoFactorAccountMissing: () => new UnauthorizedException('gone'),
  })
  return { core, store, token, jwt }
}
