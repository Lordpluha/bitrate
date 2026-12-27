import { jest } from '@jest/globals'
import type { JwtService } from '@nestjs/jwt'
import type { TokenService } from '../../../tokens/token.service'

/** A fixed refresh-token expiry, so a session write can be asserted exactly. */
export const SESSION_EXPIRES_AT = new Date('2026-01-31T00:00:00.000Z')

/** A token service whose hashes reveal their input, so each stored hash can be traced. */
export const makeAdminAuthTokenMock = (): jest.Mocked<TokenService> => {
  const mock = {
    verifyPassword: jest.fn(),
    hashToken: jest.fn(),
    generateAccessToken: jest.fn(),
    generateRefreshToken: jest.fn(),
    getRefreshTokenExpiresAt: jest.fn(),
  } as unknown as jest.Mocked<TokenService>
  mock.hashToken.mockImplementation((value: string) => `hash:${value}`)
  mock.generateAccessToken.mockResolvedValue('next-access')
  mock.generateRefreshToken.mockResolvedValue('next-refresh')
  mock.getRefreshTokenExpiresAt.mockReturnValue(SESSION_EXPIRES_AT)
  return mock
}

/** A JWT service whose verification the test controls. */
export const makeAdminAuthJwtMock = (): jest.Mocked<JwtService> =>
  ({
    verifyAsync: jest.fn(),
  }) as unknown as jest.Mocked<JwtService>
