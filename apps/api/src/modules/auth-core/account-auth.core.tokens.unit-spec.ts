import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException, UnauthorizedException } from '@nestjs/common'
import { buildCore, CLIENT } from './__tests__/fixtures/account-auth.core.fixtures'

const NOW = new Date('2026-06-01T12:00:00Z')
const HOUR_MS = 60 * 60 * 1000

describe('AccountAuthCore tokens', () => {
  let ctx: ReturnType<typeof buildCore>
  const originalSecret = process.env.JWT_SECRET

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] })
    ctx = buildCore()
  })

  afterEach(() => {
    jest.useRealTimers()
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  describe('refresh', () => {
    beforeEach(() => {
      ctx.jwt.verifyAsync.mockResolvedValue({ sub: 'account-1' } as never)
      ctx.store.findForSession.mockResolvedValue({ id: 'account-1', username: 'listener' })
    })

    it('verifies the refresh token with the JWT secret and rotates the session', async () => {
      process.env.JWT_SECRET = 'test-secret'

      const result = await ctx.core.refresh('old-refresh', CLIENT)

      expect(ctx.jwt.verifyAsync).toHaveBeenCalledWith('old-refresh', { secret: 'test-secret' })
      expect(ctx.store.rotateSession).toHaveBeenCalledWith(
        'account-1',
        'hash:old-refresh',
        expect.objectContaining({ access_token: 'hash:access', refresh_token: 'hash:refresh' }),
        CLIENT,
      )
      expect(result).toEqual({ access_token: 'access', refresh_token: 'refresh' })
    })

    it('rejects a refresh token whose session was already rotated', async () => {
      ctx.store.rotateSession.mockResolvedValue({ count: 0 })

      await expect(ctx.core.refresh('old-refresh', CLIENT)).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
    })

    it('rejects a refresh token of an account that is gone', async () => {
      ctx.store.findForSession.mockResolvedValue(null)

      await expect(ctx.core.refresh('old-refresh', CLIENT)).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
      expect(ctx.store.rotateSession).not.toHaveBeenCalled()
    })
  })

  it('createPasswordReset stores a reset that expires in one hour', async () => {
    ctx.store.findByEmail.mockResolvedValue(null)
    await expect(ctx.core.createPasswordReset('nobody@x.y')).resolves.toBeUndefined()

    ctx.store.findByEmail.mockResolvedValue({ id: 'account-1' } as never)
    const result = await ctx.core.createPasswordReset('a@b.c')

    expect(result?.rawToken).toMatch(/^[0-9a-f]{64}$/)
    expect(ctx.store.replacePasswordReset).toHaveBeenCalledWith(
      'account-1',
      `hash:${result?.rawToken}`,
      new Date(NOW.getTime() + HOUR_MS),
    )
  })

  it('resetPassword accepts a token that expires exactly now', async () => {
    ctx.store.findPasswordReset.mockResolvedValue({ accountId: 'account-1', expiresAt: NOW })

    await expect(ctx.core.resetPassword('raw', 'new-pw')).resolves.toBe('account-1')
    expect(ctx.store.applyPasswordReset).toHaveBeenCalledWith(
      'account-1',
      'hash:raw',
      'hashed:new-pw',
    )
  })

  describe('verifyEmail', () => {
    it('marks the email verified for a live token', async () => {
      ctx.store.findEmailVerification.mockResolvedValue({
        accountId: 'account-1',
        expiresAt: new Date(NOW.getTime() + 1),
      })

      await ctx.core.verifyEmail('raw')

      expect(ctx.store.findEmailVerification).toHaveBeenCalledWith('hash:raw')
      expect(ctx.store.markEmailVerified).toHaveBeenCalledWith('account-1')
    })

    it('accepts a token that expires exactly now', async () => {
      ctx.store.findEmailVerification.mockResolvedValue({ accountId: 'account-1', expiresAt: NOW })

      await ctx.core.verifyEmail('raw')

      expect(ctx.store.markEmailVerified).toHaveBeenCalledWith('account-1')
    })

    it.each<[string, { accountId: string; expiresAt: Date } | null]>([
      ['unknown', null],
      ['expired', { accountId: 'account-1', expiresAt: new Date(NOW.getTime() - 1) }],
    ])('rejects an %s token', async (_label, record) => {
      ctx.store.findEmailVerification.mockResolvedValue(record)

      await expect(ctx.core.verifyEmail('raw')).rejects.toBeInstanceOf(BadRequestException)
      expect(ctx.store.markEmailVerified).not.toHaveBeenCalled()
    })
  })

  it('issueEmailVerificationToken stores a token that expires in 24 hours', async () => {
    const rawToken = await ctx.core.issueEmailVerificationToken('account-1')

    expect(rawToken).toMatch(/^[0-9a-f]{64}$/)
    expect(ctx.store.replaceEmailVerification).toHaveBeenCalledWith(
      'account-1',
      `hash:${rawToken}`,
      new Date(NOW.getTime() + 24 * HOUR_MS),
    )
  })
})
