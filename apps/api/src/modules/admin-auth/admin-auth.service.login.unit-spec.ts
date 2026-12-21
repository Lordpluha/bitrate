import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { HttpStatus, UnauthorizedException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { TokenService } from '../tokens/token.service'
import { buildRawStaff } from './__tests__/fixtures/admin-auth.fixtures'
import {
  makeAdminAuthJwtMock,
  makeAdminAuthTokenMock,
  SESSION_EXPIRES_AT,
} from './__tests__/fixtures/admin-auth.service.fixtures'
import { AdminAuthService } from './admin-auth.service'

const NOW = new Date('2026-01-01T12:00:00.000Z')

describe('AdminAuthService.loginStaff', () => {
  let service: AdminAuthService
  let prisma: PrismaMock
  let token: jest.Mocked<TokenService>
  let jwt: jest.Mocked<JwtService>

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    prisma = prismaMock
    token = makeAdminAuthTokenMock()
    jwt = makeAdminAuthJwtMock()
    service = new AdminAuthService(jwt, prisma, token)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const loginRejection = async (email: string): Promise<unknown> =>
    service.loginStaff(email, 'password').then(
      () => undefined,
      (error: unknown) => error,
    )

  it('looks the account up by case-insensitive email among live staff', async () => {
    prisma.staff.findFirst.mockResolvedValue(null)

    await loginRejection('Ops@Bitrate.app')

    expect(prisma.staff.findFirst).toHaveBeenCalledWith({
      where: { email: { equals: 'Ops@Bitrate.app', mode: 'insensitive' }, deletedAt: null },
    })
  })

  it('answers a locked account with 429 without checking the password', async () => {
    const staff = buildRawStaff({ lockedUntil: new Date(NOW.getTime() + 1) })
    prisma.staff.findFirst.mockResolvedValue(staff as never)
    token.verifyPassword.mockResolvedValue(true as never)

    const error = await loginRejection(staff.email)

    expect(error).not.toBeInstanceOf(UnauthorizedException)
    expect((error as { getStatus: () => number }).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS)
    expect(token.verifyPassword).not.toHaveBeenCalled()
    expect(prisma.staffSession.create).not.toHaveBeenCalled()
  })

  it('treats a lock that ends exactly now as expired', async () => {
    const staff = buildRawStaff({ failedLoginAttempts: 5, lockedUntil: new Date(NOW) })
    prisma.staff.findFirst.mockResolvedValue(staff as never)
    prisma.staff.update.mockResolvedValue({
      ...staff,
      failedLoginAttempts: 0,
      lockedUntil: null,
    } as never)
    token.verifyPassword.mockResolvedValue(true as never)

    await expect(service.loginStaff(staff.email, 'password')).resolves.toEqual({
      access_token: 'next-access',
      refresh_token: 'next-refresh',
    })
  })

  it('rejects bad credentials with an "Invalid credentials" body', async () => {
    prisma.staff.findFirst.mockResolvedValue(null)

    const error = await loginRejection('nobody@bitrate.app')

    expect(error).toBeInstanceOf(UnauthorizedException)
    expect((error as UnauthorizedException).getResponse()).toEqual({
      message: 'Invalid credentials',
    })
  })

  it('resets earlier failed attempts after a successful login', async () => {
    const staff = buildRawStaff({ failedLoginAttempts: 2 })
    prisma.staff.findFirst.mockResolvedValue(staff as never)
    token.verifyPassword.mockResolvedValue(true as never)

    await service.loginStaff(staff.email, 'password')

    expect(prisma.staff.update).toHaveBeenCalledTimes(1)
    expect(prisma.staff.update).toHaveBeenCalledWith({
      where: { id: staff.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    })
  })

  it('leaves a clean account untouched after a successful login', async () => {
    const staff = buildRawStaff({ failedLoginAttempts: 0, lockedUntil: null })
    prisma.staff.findFirst.mockResolvedValue(staff as never)
    token.verifyPassword.mockResolvedValue(true as never)

    await service.loginStaff(staff.email, 'password')

    expect(prisma.staff.update).not.toHaveBeenCalled()
  })

  it('stores hashes of the issued tokens as a new session', async () => {
    const staff = buildRawStaff()
    prisma.staff.findFirst.mockResolvedValue(staff as never)
    token.verifyPassword.mockResolvedValue(true as never)

    await service.loginStaff(staff.email, 'password')

    expect(prisma.staffSession.create).toHaveBeenCalledWith({
      data: {
        access_token: 'hash:next-access',
        refresh_token: 'hash:next-refresh',
        staffId: staff.id,
        expiresAt: SESSION_EXPIRES_AT,
      },
    })
  })
})
