import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { JWTPayload } from '@modules/tokens'
import type { TokenService } from '@modules/tokens/token.service'
import { type ExecutionContext, Logger } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { prismaMock } from '@test/mocks'
import type { Request } from 'express'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { SessionAuthGuard, type SessionTokenHashes, sessionAuth } from './session-auth.guard'
import { UNAUTHORIZED_ERRORS } from './unauthorized.errors'

interface TestAccount {
  id: string
}

const ACCOUNT: TestAccount = { id: 'acc-1' }

class TestGuard extends SessionAuthGuard<TestAccount> {
  protected readonly audience = 'user' as const
  readonly findAccountMock = jest.fn<(id: string) => Promise<TestAccount | null>>()
  readonly findSessionMock =
    jest.fn<(accountId: string, tokens: SessionTokenHashes) => Promise<unknown>>()
  readonly attachMock = jest.fn<(request: Request, account: TestAccount) => void>()

  protected findAccount(id: string) {
    return this.findAccountMock(id)
  }

  protected findSession(accountId: string, tokens: SessionTokenHashes) {
    return this.findSessionMock(accountId, tokens)
  }

  protected attach(request: Request, account: TestAccount) {
    this.attachMock(request, account)
  }
}

class Routes {
  @sessionAuth(TestGuard, 'access', 'user')
  access() {
    return 'access'
  }

  @sessionAuth(TestGuard, 'refresh', 'user')
  refresh() {
    return 'refresh'
  }

  unguarded() {
    return 'unguarded'
  }
}

const contextFor = (handler: () => string, request: Request): ExecutionContext => {
  const context = mockDeep<ExecutionContext>()
  context.getHandler.mockReturnValue(handler)
  context.getClass.mockReturnValue(Routes)
  context.switchToHttp.mockReturnValue({
    getRequest: <T = Request>() => request as T,
    getResponse: <T = unknown>() => undefined as T,
    getNext: <T = unknown>() => undefined as T,
  })
  return context
}

const requestWith = (cookies: Record<string, string>) => ({ cookies }) as Request

const payloadFor = (type: JWTPayload['type']): JWTPayload => ({
  sub: ACCOUNT.id,
  username: 'ana',
  type,
})

describe('SessionAuthGuard', () => {
  let guard: TestGuard
  let tokenService: DeepMockProxy<TokenService>

  beforeEach(() => {
    tokenService = mockDeep<TokenService>()
    tokenService.verifyToken.mockImplementation((token) =>
      token.startsWith('stale')
        ? Promise.reject(new Error('jwt expired'))
        : Promise.resolve(payloadFor('user')),
    )
    tokenService.hashToken.mockImplementation((token) => `hash:${token}`)
    guard = new TestGuard(prismaMock, new Reflector(), tokenService)
    guard.findAccountMock.mockResolvedValue(ACCOUNT)
    guard.findSessionMock.mockResolvedValue({ id: 'session-1' })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('admits an access route and matches the session on both hashed cookies', async () => {
    const request = requestWith({ user_access_token: 'a', user_refresh_token: 'r' })

    await expect(guard.canActivate(contextFor(Routes.prototype.access, request))).resolves.toBe(
      true,
    )

    expect(tokenService.verifyToken).toHaveBeenCalledWith('a')
    expect(guard.findAccountMock).toHaveBeenCalledWith(ACCOUNT.id)
    expect(guard.findSessionMock).toHaveBeenCalledWith(ACCOUNT.id, {
      access_token: 'hash:a',
      refresh_token: 'hash:r',
    })
    expect(guard.attachMock).toHaveBeenCalledWith(request, ACCOUNT)
    expect(request).toMatchObject({ user_access_token: 'a', user_refresh_token: 'r' })
  })

  it('does not constrain the session by a refresh cookie the request lacks', async () => {
    const request = requestWith({ user_access_token: 'a' })

    await guard.canActivate(contextFor(Routes.prototype.access, request))

    expect(guard.findSessionMock).toHaveBeenCalledWith(ACCOUNT.id, { access_token: 'hash:a' })
    expect('user_refresh_token' in request).toBe(false)
  })

  it('admits a refresh route with only the refresh cookie', async () => {
    const request = requestWith({ user_refresh_token: 'r' })

    await expect(guard.canActivate(contextFor(Routes.prototype.refresh, request))).resolves.toBe(
      true,
    )

    expect(tokenService.verifyToken).toHaveBeenCalledWith('r')
    expect(guard.findSessionMock).toHaveBeenCalledWith(ACCOUNT.id, { refresh_token: 'hash:r' })
    expect('user_access_token' in request).toBe(false)
    expect(request).toMatchObject({ user_refresh_token: 'r' })
  })

  it('verifies only the refresh token on a refresh route, ignoring a stale access cookie', async () => {
    const request = requestWith({ user_access_token: 'stale-a', user_refresh_token: 'r' })

    await expect(guard.canActivate(contextFor(Routes.prototype.refresh, request))).resolves.toBe(
      true,
    )
    expect(tokenService.verifyToken).toHaveBeenCalledTimes(1)
    expect(tokenService.verifyToken).toHaveBeenCalledWith('r')
  })

  it.each([
    ['access', Routes.prototype.access, UNAUTHORIZED_ERRORS.ACCESS_TOKEN_REQUIRED],
    ['refresh', Routes.prototype.refresh, UNAUTHORIZED_ERRORS.REFRESH_TOKEN_REQUIRED],
    ['undeclared', Routes.prototype.unguarded, UNAUTHORIZED_ERRORS.INVALID_TOKEN_REQUIREMENT],
  ])('rejects an %s route without its cookie', async (_label, handler, message) => {
    await expect(guard.canActivate(contextFor(handler, requestWith({})))).rejects.toThrow(message)
  })

  it('rejects a token issued to another audience before looking up the account', async () => {
    tokenService.verifyToken.mockResolvedValue(payloadFor('artist'))
    const request = requestWith({ user_access_token: 'a' })

    await expect(guard.canActivate(contextFor(Routes.prototype.access, request))).rejects.toThrow(
      UNAUTHORIZED_ERRORS.USER_NOT_FOUND,
    )
    expect(guard.findAccountMock).not.toHaveBeenCalled()
    expect(guard.attachMock).not.toHaveBeenCalled()
  })

  it.each([
    ['account', UNAUTHORIZED_ERRORS.USER_NOT_FOUND],
    ['session', UNAUTHORIZED_ERRORS.SESSION_NOT_FOUND],
  ])('rejects when the %s is gone', async (missing, message) => {
    if (missing === 'account') guard.findAccountMock.mockResolvedValue(null)
    else guard.findSessionMock.mockResolvedValue(null)
    const request = requestWith({ user_access_token: 'a' })

    await expect(guard.canActivate(contextFor(Routes.prototype.access, request))).rejects.toThrow(
      message,
    )
    expect(guard.attachMock).not.toHaveBeenCalled()
  })

  it('logs an unexpected failure and answers with an invalid-token 401', async () => {
    const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    const failure = new Error('db down')
    guard.findAccountMock.mockRejectedValue(failure)
    const request = requestWith({ user_access_token: 'a' })

    await expect(guard.canActivate(contextFor(Routes.prototype.access, request))).rejects.toThrow(
      UNAUTHORIZED_ERRORS.INVALID_OR_EXPIRED_TOKEN,
    )
    expect(logError).toHaveBeenCalledWith(expect.any(String), failure)
  })
})
