import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ExecutionContext } from '@nestjs/common'
import type { Reflector } from '@nestjs/core'
import type { User } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Request } from 'express'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { TokenService } from '../tokens/token.service'
import { buildUser } from '../users/__tests__/fixtures/users.fixtures'
import { buildUserSession } from './__tests__/fixtures/users-auth.fixtures'
import { UNAUTHORIZED_ERRORS } from './errors/unauthorized.errors'
import { UserAuthGuard } from './users-auth.guard'

const NOW = new Date('2026-06-01T12:00:00.000Z')

type GuardedRequest = { cookies: Record<string, string>; user?: User }

const contextFor = (request: GuardedRequest): ExecutionContext => {
  const context = mockDeep<ExecutionContext>()
  context.switchToHttp.mockReturnValue({
    getRequest: <T = Request>() => request as T,
    getResponse: <T = unknown>() => undefined as T,
    getNext: <T = unknown>() => undefined as T,
  })
  return context
}

/** The session lookup and the attached user, which the base guard delegates to this class. */
describe('UserAuthGuard session lookup', () => {
  let prisma: PrismaMock
  let tokenService: DeepMockProxy<TokenService>
  let guard: UserAuthGuard
  const user = buildUser({ id: 'user-1' })

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    prisma = prismaMock
    const reflector = mockDeep<Reflector>()
    reflector.getAllAndOverride.mockReturnValue('access')
    tokenService = mockDeep<TokenService>()
    tokenService.hashToken.mockImplementation((token: string) => `hash:${token}`)
    tokenService.verifyToken.mockResolvedValue({ sub: 'user-1', username: 'user', type: 'user' })
    prisma.user.findFirst.mockResolvedValue(user)
    guard = new UserAuthGuard(prisma, reflector, tokenService)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('attaches the user whose unexpired session matches the cookies', async () => {
    prisma.userSession.findFirst.mockResolvedValue(buildUserSession())
    const request: GuardedRequest = {
      cookies: { user_access_token: 'access', user_refresh_token: 'refresh' },
    }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(request.user).toBe(user)
    expect(prisma.userSession.findFirst).toHaveBeenCalledWith({
      where: {
        access_token: 'hash:access',
        refresh_token: 'hash:refresh',
        expiresAt: { gt: NOW },
        userId: 'user-1',
      },
    })
  })

  it('rejects when no unexpired session matches', async () => {
    prisma.userSession.findFirst.mockResolvedValue(null)
    const request: GuardedRequest = { cookies: { user_access_token: 'access' } }

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(
      UNAUTHORIZED_ERRORS.SESSION_NOT_FOUND,
    )
    expect(request.user).toBeUndefined()
  })
})
