import { afterEach, beforeEach, describe, expect, it, type jest } from '@jest/globals'
import { UnauthorizedException } from '@nestjs/common'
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
import { STAFF_SAFE_SELECT } from './orm'

describe('AdminAuthService sessions', () => {
  let service: AdminAuthService
  let prisma: PrismaMock
  let token: jest.Mocked<TokenService>
  let jwt: jest.Mocked<JwtService>
  const originalSecret = process.env.JWT_SECRET

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret'
    resetPrismaMock()
    prisma = prismaMock
    token = makeAdminAuthTokenMock()
    jwt = makeAdminAuthJwtMock()
    service = new AdminAuthService(jwt, prisma, token)
  })

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret
  })

  describe('refresh', () => {
    const staff = buildRawStaff()

    const arrangeValidRefresh = (count: number) => {
      jwt.verifyAsync.mockResolvedValue({ sub: staff.id, username: staff.username } as never)
      prisma.staff.findFirst.mockResolvedValue(staff as never)
      prisma.staffSession.updateMany.mockResolvedValue({ count } as never)
    }

    it('rotates the matching session and returns the new token pair', async () => {
      arrangeValidRefresh(1)

      await expect(service.refresh('old-refresh')).resolves.toEqual({
        access_token: 'next-access',
        refresh_token: 'next-refresh',
      })
      expect(prisma.staffSession.updateMany).toHaveBeenCalledWith({
        where: { staffId: staff.id, refresh_token: 'hash:old-refresh' },
        data: {
          access_token: 'hash:next-access',
          refresh_token: 'hash:next-refresh',
          expiresAt: SESSION_EXPIRES_AT,
        },
      })
    })

    it('verifies the token with the JWT secret', async () => {
      arrangeValidRefresh(1)

      await service.refresh('old-refresh')

      expect(jwt.verifyAsync).toHaveBeenCalledWith('old-refresh', { secret: 'test-secret' })
    })

    it('loads the live staff member named by the token subject', async () => {
      arrangeValidRefresh(1)

      await service.refresh('old-refresh')

      expect(prisma.staff.findFirst).toHaveBeenCalledWith({
        where: { id: staff.id, deletedAt: null },
      })
    })

    it.each([0, 2])('rejects when %i sessions match the token', async (count) => {
      arrangeValidRefresh(count)

      await expect(service.refresh('old-refresh')).rejects.toThrow(UnauthorizedException)
    })
  })

  describe('logout', () => {
    it('deletes only the session of the presented access token', async () => {
      const staff = buildRawStaff()
      prisma.staff.findFirst.mockResolvedValue(staff as never)

      await expect(service.logout(staff.id, 'current-access')).resolves.toBeUndefined()

      expect(prisma.staff.findFirst).toHaveBeenCalledWith({
        where: { id: staff.id, deletedAt: null },
      })
      expect(prisma.staffSession.deleteMany).toHaveBeenCalledWith({
        where: { staffId: staff.id, access_token: 'hash:current-access' },
      })
    })
  })

  describe('me', () => {
    it('returns null for an unknown or deleted staff member', async () => {
      prisma.staff.findFirst.mockResolvedValue(null)

      await expect(service.me('staff-1')).resolves.toBeNull()
    })

    it('reads only safe fields and flattens the role to its name', async () => {
      const { password: _password, ...safe } = buildRawStaff()
      const row = { ...safe, role: { name: 'MODERATOR' } }
      prisma.staff.findFirst.mockResolvedValue(row as never)

      const result = await service.me(safe.id)

      expect(prisma.staff.findFirst).toHaveBeenCalledWith({
        where: { id: safe.id, deletedAt: null },
        select: STAFF_SAFE_SELECT,
      })
      expect(result).toEqual({ ...safe, role: 'MODERATOR', permissions: safe.permissions })
    })
  })
})
