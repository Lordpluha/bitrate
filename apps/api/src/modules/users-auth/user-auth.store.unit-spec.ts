import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { UsersPrivateService } from '@modules/users/users.private.service'
import type { UsersService } from '@modules/users/users.service'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { UserAuthStore } from './user-auth.store'

const NOW = new Date('2026-06-01T12:00:00.000Z')
const EXPIRES_AT = new Date('2026-06-02T12:00:00.000Z')

describe('UserAuthStore', () => {
  let prisma: PrismaMock
  let store: UserAuthStore

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    store = new UserAuthStore(prisma, mockDeep<UsersService>(), mockDeep<UsersPrivateService>())
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('rotates only the session of this user holding the presented refresh token', async () => {
    const next = {
      access_token: 'next-access',
      refresh_token: 'next-refresh',
      expiresAt: EXPIRES_AT,
    }

    await store.rotateSession('user-1', 'refresh-hash', next)

    expect(prisma.userSession.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', refresh_token: 'refresh-hash' },
      data: next,
    })
  })

  describe('findPasswordReset', () => {
    it('looks the reset up by its token and maps it to the account', async () => {
      prisma.userPasswordReset.findUnique.mockResolvedValue({
        id: 'reset-1',
        userId: 'user-1',
        token: 'reset-token',
        expiresAt: EXPIRES_AT,
        createdAt: NOW,
      })

      await expect(store.findPasswordReset('reset-token')).resolves.toEqual({
        accountId: 'user-1',
        expiresAt: EXPIRES_AT,
      })
      expect(prisma.userPasswordReset.findUnique).toHaveBeenCalledWith({
        where: { token: 'reset-token' },
      })
    })
  })

  it('applies a password reset by consuming its token and ending every session', async () => {
    await store.applyPasswordReset('user-1', 'reset-token', 'new-hash')

    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { password: 'new-hash', failedLoginAttempts: 0, lockedUntil: null },
    })
    expect(prisma.userPasswordReset.delete).toHaveBeenCalledWith({
      where: { token: 'reset-token' },
    })
    expect(prisma.userSession.deleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
  })

  it('replaces earlier email verifications of the user with the new token in one transaction', async () => {
    await store.replaceEmailVerification('user-1', 'verify-token', EXPIRES_AT)

    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(prisma.userEmailVerification.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    })
    expect(prisma.userEmailVerification.create).toHaveBeenCalledWith({
      data: { userId: 'user-1', token: 'verify-token', expiresAt: EXPIRES_AT },
    })
  })

  describe('findEmailVerification', () => {
    it('looks the verification up by its token and maps it to the account', async () => {
      prisma.userEmailVerification.findUnique.mockResolvedValue({
        id: 'verification-1',
        userId: 'user-1',
        token: 'verify-token',
        expiresAt: EXPIRES_AT,
        createdAt: NOW,
      })

      await expect(store.findEmailVerification('verify-token')).resolves.toEqual({
        accountId: 'user-1',
        expiresAt: EXPIRES_AT,
      })
      expect(prisma.userEmailVerification.findUnique).toHaveBeenCalledWith({
        where: { token: 'verify-token' },
      })
    })

    it('returns null for an unknown token', async () => {
      prisma.userEmailVerification.findUnique.mockResolvedValue(null)

      await expect(store.findEmailVerification('missing')).resolves.toBeNull()
    })
  })

  it('marks the email verified now and drops the user verifications in one transaction', async () => {
    jest.useFakeTimers({ now: NOW })

    await store.markEmailVerified('user-1')

    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { emailVerifiedAt: NOW },
    })
    expect(prisma.userEmailVerification.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    })
  })
})
