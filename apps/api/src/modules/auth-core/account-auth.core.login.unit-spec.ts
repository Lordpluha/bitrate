import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { HttpException, HttpStatus, UnauthorizedException } from '@nestjs/common'
import { buildCore, buildCredentials } from './__tests__/fixtures/account-auth.core.fixtures'

const NOW = new Date('2026-06-01T12:00:00Z')

describe('AccountAuthCore.verifyCredentials', () => {
  let ctx: ReturnType<typeof buildCore>

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] })
    ctx = buildCore()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('answers 429 while the lock is still in the future', async () => {
    ctx.store.findByEmail.mockResolvedValue(
      buildCredentials({ lockedUntil: new Date(NOW.getTime() + 1) }),
    )

    const error = await ctx.core.verifyCredentials('a@b.c', 'pw').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(HttpException)
    expect((error as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS)
  })

  it('lets the account in once the lock ends exactly now, with a fresh attempt window', async () => {
    ctx.store.findByEmail.mockResolvedValue(
      buildCredentials({ failedLoginAttempts: 5, lockedUntil: new Date(NOW) }),
    )

    const account = await ctx.core.verifyCredentials('a@b.c', 'pw')

    expect(account).toEqual(
      expect.objectContaining({ id: 'account-1', failedLoginAttempts: 0, lockedUntil: null }),
    )
    expect(ctx.token.verifyPassword).toHaveBeenCalledWith('pw', 'hashed-password')
    expect(ctx.store.resetFailedLogins).toHaveBeenCalledWith('account-1')
    expect(ctx.store.incrementFailedLogins).not.toHaveBeenCalled()
  })

  it('rejects an account whose email is not verified', async () => {
    ctx.store.findByEmail.mockResolvedValue(buildCredentials({ emailVerifiedAt: null }))

    const error = await ctx.core.verifyCredentials('a@b.c', 'pw').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(UnauthorizedException)
    expect((error as UnauthorizedException).getResponse()).toEqual({
      message: 'Email address is not verified',
    })
  })

  it('clears earlier failed attempts after a successful password check', async () => {
    ctx.store.findByEmail.mockResolvedValue(buildCredentials({ failedLoginAttempts: 2 }))

    await ctx.core.verifyCredentials('a@b.c', 'pw')

    expect(ctx.store.resetFailedLogins).toHaveBeenCalledTimes(1)
    expect(ctx.store.resetFailedLogins).toHaveBeenCalledWith('account-1')
  })

  it('leaves a clean account untouched', async () => {
    const found = buildCredentials()
    ctx.store.findByEmail.mockResolvedValue(found)

    await expect(ctx.core.verifyCredentials('a@b.c', 'pw')).resolves.toBe(found)
    expect(ctx.store.resetFailedLogins).not.toHaveBeenCalled()
  })

  it('rejects a wrong password as invalid credentials', async () => {
    ctx.store.findByEmail.mockResolvedValue(buildCredentials())
    ctx.token.verifyPassword.mockResolvedValue(false)

    const error = await ctx.core.verifyCredentials('a@b.c', 'bad').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(UnauthorizedException)
    expect(ctx.store.incrementFailedLogins).toHaveBeenCalledWith('account-1')
  })
})
