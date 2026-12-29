import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import { UnauthorizedException } from '@nestjs/common'
import type { Reflector } from '@nestjs/core'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { buildStaff, buildStaffSession } from './__tests__/fixtures/admin-auth.fixtures'
import { AdminAuthGuard } from './admin-auth.guard'
import { UNAUTHORIZED_ERRORS } from './errors'

/** The token requirement a route declares. */
type Requirement = 'access' | 'refresh'

const NOW = new Date('2026-12-01T12:00:00.000Z')

const makeReflector = (requirement: Requirement) =>
  ({
    getAllAndOverride: jest.fn((key: string) =>
      key === 'tokenRequirement' ? requirement : undefined,
    ),
  }) as unknown as Reflector

const makeRequest = (cookies: Record<string, string>): Record<string, unknown> => ({ cookies })

const makeContext = (req: Record<string, unknown>) => ({
  getHandler: () => ({}),
  getClass: () => ({}),
  switchToHttp: () => ({ getRequest: () => req }),
})

describe('AdminAuthGuard — session lookup', () => {
  let tokenService: jest.Mocked<TokenService>

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] })
    resetPrismaMock()
    tokenService = {
      verifyToken: jest.fn(),
      hashToken: jest.fn((token: string) => `hashed:${token}`),
    } as unknown as jest.Mocked<TokenService>
    tokenService.verifyToken.mockResolvedValue({
      sub: 'staff-1',
      username: 'ops',
      type: 'staff',
    } as never)
    prismaMock.staff.findFirst.mockResolvedValue(buildStaff() as never)
    prismaMock.staffSession.findFirst.mockResolvedValue(buildStaffSession() as never)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const run = (requirement: Requirement, req: Record<string, unknown>) =>
    new AdminAuthGuard(prismaMock, makeReflector(requirement), tokenService).canActivate(
      makeContext(req) as never,
    )

  it('verifies the access token on an access route, even when a refresh cookie is present', async () => {
    await run('access', makeRequest({ staff_access_token: 'at', staff_refresh_token: 'rt' }))

    expect(tokenService.verifyToken).toHaveBeenCalledWith('at')
  })

  it('verifies the refresh token on a refresh route, even when an access cookie is present', async () => {
    await run('refresh', makeRequest({ staff_access_token: 'at', staff_refresh_token: 'rt' }))

    expect(tokenService.verifyToken).toHaveBeenCalledWith('rt')
  })

  it('rejects a non-staff token even when a staff record and session would match', async () => {
    tokenService.verifyToken.mockResolvedValue({
      sub: 'staff-1',
      username: 'ops',
      type: 'artist',
    } as never)

    await expect(run('access', makeRequest({ staff_access_token: 'at' }))).rejects.toThrow(
      UNAUTHORIZED_ERRORS.STAFF_NOT_FOUND,
    )
    expect(prismaMock.staff.findFirst).not.toHaveBeenCalled()
  })

  it('loads only a live staff record for the token subject, with its role name and flag', async () => {
    await run('access', makeRequest({ staff_access_token: 'at' }))

    expect(prismaMock.staff.findFirst).toHaveBeenCalledWith({
      where: { id: 'staff-1', deletedAt: null },
      include: { role: { select: { name: true, builtIn: true } } },
    })
  })

  it('matches an unexpired session by the hashed access token alone', async () => {
    await run('access', makeRequest({ staff_access_token: 'at' }))

    expect(prismaMock.staffSession.findFirst).toHaveBeenCalledWith({
      where: { access_token: 'hashed:at', staffId: 'staff-1', expiresAt: { gt: NOW } },
    })
  })

  it('matches an unexpired session by the hashed refresh token alone', async () => {
    await run('refresh', makeRequest({ staff_refresh_token: 'rt' }))

    expect(prismaMock.staffSession.findFirst).toHaveBeenCalledWith({
      where: { refresh_token: 'hashed:rt', staffId: 'staff-1', expiresAt: { gt: NOW } },
    })
  })

  it('matches a session by both hashed tokens when both cookies are sent', async () => {
    await run('access', makeRequest({ staff_access_token: 'at', staff_refresh_token: 'rt' }))

    expect(prismaMock.staffSession.findFirst).toHaveBeenCalledWith({
      where: {
        access_token: 'hashed:at',
        refresh_token: 'hashed:rt',
        staffId: 'staff-1',
        expiresAt: { gt: NOW },
      },
    })
  })

  it('maps an unexpected failure to INVALID_OR_EXPIRED_TOKEN', async () => {
    prismaMock.staff.findFirst.mockRejectedValue(new Error('db down') as never)

    const result = run('access', makeRequest({ staff_access_token: 'at' }))

    await expect(result).rejects.toThrow(UnauthorizedException)
    await expect(result).rejects.toThrow(UNAUTHORIZED_ERRORS.INVALID_OR_EXPIRED_TOKEN)
  })
})

describe('AdminAuthGuard — request tokens', () => {
  beforeEach(() => {
    resetPrismaMock()
    prismaMock.staff.findFirst.mockResolvedValue(buildStaff() as never)
    prismaMock.staffSession.findFirst.mockResolvedValue(buildStaffSession() as never)
  })

  const run = (requirement: Requirement, req: Record<string, unknown>) => {
    const tokenService = {
      verifyToken: jest.fn(() =>
        Promise.resolve({ sub: 'staff-1', username: 'ops', type: 'staff' }),
      ),
      hashToken: jest.fn((token: string) => `hashed:${token}`),
    } as unknown as TokenService
    return new AdminAuthGuard(prismaMock, makeReflector(requirement), tokenService).canActivate(
      makeContext(req) as never,
    )
  }

  it('exposes only the access token when only the access cookie is sent', async () => {
    const req = makeRequest({ staff_access_token: 'at' })

    await run('access', req)

    expect(req.staff_access_token).toBe('at')
    expect('staff_refresh_token' in req).toBe(false)
  })

  it('exposes only the refresh token when only the refresh cookie is sent', async () => {
    const req = makeRequest({ staff_refresh_token: 'rt' })

    await run('refresh', req)

    expect(req.staff_refresh_token).toBe('rt')
    expect('staff_access_token' in req).toBe(false)
  })
})
