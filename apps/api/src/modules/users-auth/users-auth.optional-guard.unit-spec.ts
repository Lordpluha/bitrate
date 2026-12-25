import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ExecutionContext } from '@nestjs/common'
import type { User } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Request } from 'express'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { TokenService } from '../tokens/token.service'
import { buildUser } from '../users/__tests__/fixtures/users.fixtures'
import { buildUserSession } from './__tests__/fixtures/users-auth.fixtures'
import { OptionalUserAuthGuard } from './users-auth.guard'

const NOW = new Date('2026-06-01T12:00:00.000Z')

type OptionalRequest = { cookies: Record<string, string>; user?: User }

const contextFor = (request: OptionalRequest): ExecutionContext => {
  const context = mockDeep<ExecutionContext>()
  context.switchToHttp.mockReturnValue({
    getRequest: <T = Request>() => request as T,
    getResponse: <T = unknown>() => undefined as T,
    getNext: <T = unknown>() => undefined as T,
  })
  return context
}

describe('OptionalUserAuthGuard', () => {
  let prisma: PrismaMock
  let tokenService: DeepMockProxy<TokenService>
  let guard: OptionalUserAuthGuard
  const user = buildUser({ id: 'user-1' })

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    prisma = prismaMock
    tokenService = mockDeep<TokenService>()
    tokenService.hashToken.mockImplementation((token: string) => `hash:${token}`)
    tokenService.verifyToken.mockResolvedValue({ sub: 'user-1', username: 'user', type: 'user' })
    prisma.user.findFirst.mockResolvedValue(user)
    prisma.userSession.findFirst.mockResolvedValue(buildUserSession())
    guard = new OptionalUserAuthGuard(prisma, tokenService)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('lets an anonymous request through without verifying anything', async () => {
    const request: OptionalRequest = { cookies: {} }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(tokenService.verifyToken).not.toHaveBeenCalled()
    expect(request.user).toBeUndefined()
  })

  it('attaches the user whose live session matches both cookies', async () => {
    const request: OptionalRequest = {
      cookies: { user_access_token: 'access', user_refresh_token: 'refresh' },
    }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(request.user).toBe(user)
    expect(tokenService.verifyToken).toHaveBeenCalledWith('access')
    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { id: 'user-1', deletedAt: null },
    })
    expect(prisma.userSession.findFirst).toHaveBeenCalledWith({
      where: {
        access_token: 'hash:access',
        refresh_token: 'hash:refresh',
        expiresAt: { gt: NOW },
        userId: 'user-1',
      },
    })
  })

  it('matches the session by the access token alone when no refresh cookie is sent', async () => {
    const request: OptionalRequest = { cookies: { user_access_token: 'access' } }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(request.user).toBe(user)
    expect(prisma.userSession.findFirst).toHaveBeenCalledWith({
      where: { access_token: 'hash:access', expiresAt: { gt: NOW }, userId: 'user-1' },
    })
  })

  it('stays anonymous for a token of another audience', async () => {
    tokenService.verifyToken.mockResolvedValue({ sub: 'artist-1', username: 'a', type: 'artist' })
    const request: OptionalRequest = { cookies: { user_access_token: 'access' } }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(prisma.user.findFirst).not.toHaveBeenCalled()
    expect(request.user).toBeUndefined()
  })

  it('stays anonymous when the account is missing or deleted', async () => {
    prisma.user.findFirst.mockResolvedValue(null)
    const request: OptionalRequest = { cookies: { user_access_token: 'access' } }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(prisma.userSession.findFirst).not.toHaveBeenCalled()
    expect(request.user).toBeUndefined()
  })

  it('stays anonymous when no live session matches the cookies', async () => {
    prisma.userSession.findFirst.mockResolvedValue(null)
    const request: OptionalRequest = { cookies: { user_access_token: 'access' } }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(request.user).toBeUndefined()
  })

  it('stays anonymous instead of failing when the token is invalid', async () => {
    tokenService.verifyToken.mockRejectedValue(new Error('expired'))
    const request: OptionalRequest = { cookies: { user_access_token: 'access' } }

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true)
    expect(request.user).toBeUndefined()
  })
})
