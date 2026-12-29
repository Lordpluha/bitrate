import type { MailService } from '@infra/mail/mail.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { TokenService } from '../tokens/token.service'
import type { PlaybackSessionService } from '../tracks/playback/playback-session.service'
import type { UsersPrivateService } from '../users/users.private.service'
import type { UsersService } from '../users/users.service'
import { UserAuthService } from './user-auth.service'

const NOW = new Date('2026-12-01T12:00:00.000Z')

describe('UserAuthService sign-in sessions', () => {
  let service: UserAuthService
  let token: DeepMockProxy<TokenService>
  let playbackSessions: DeepMockProxy<PlaybackSessionService>

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    token = mockDeep<TokenService>()
    token.hashToken.mockImplementation((value) => `hashed-${value}`)
    playbackSessions = mockDeep<PlaybackSessionService>()
    service = new UserAuthService(
      mockDeep<UsersService>(),
      mockDeep<UsersPrivateService>(),
      mockDeep<JwtService>(),
      prismaMock,
      token,
      mockDeep<MailService>(),
      playbackSessions,
    )
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('getSessions', () => {
    const EXPIRES = new Date('2026-12-31T12:00:00.000Z')
    /** The rows as the query selects them. */
    const sessions = [
      { id: 's-1', createdAt: NOW, expiresAt: EXPIRES, access_token: 'hashed-current' },
      { id: 's-2', createdAt: NOW, expiresAt: EXPIRES, access_token: 'hashed-other' },
    ]

    it("lists the user's unexpired sessions, newest first, without token hashes", async () => {
      prismaMock.userSession.findMany.mockResolvedValue(sessions as never)

      const result = await service.getSessions('user-1', 'current')

      expect(prismaMock.userSession.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', expiresAt: { gt: NOW } },
        orderBy: { createdAt: 'desc' },
        select: { id: true, createdAt: true, expiresAt: true, access_token: true },
      })
      expect(result).toEqual([
        { id: 's-1', createdAt: NOW, expiresAt: EXPIRES, current: true },
        { id: 's-2', createdAt: NOW, expiresAt: EXPIRES, current: false },
      ])
    })

    it('marks no session as current without an access token', async () => {
      prismaMock.userSession.findMany.mockResolvedValue(sessions as never)

      const result = await service.getSessions('user-1')

      expect(result.map((session) => session.current)).toEqual([false, false])
      expect(token.hashToken).not.toHaveBeenCalled()
    })
  })

  describe('revokeSession', () => {
    it('deletes only the named session of that user', async () => {
      prismaMock.userSession.deleteMany.mockResolvedValue({ count: 1 })

      await service.revokeSession('user-1', 'session-1')

      expect(prismaMock.userSession.deleteMany).toHaveBeenCalledWith({
        where: { id: 'session-1', userId: 'user-1' },
      })
    })

    it('answers 400 for a session the user does not own', async () => {
      prismaMock.userSession.deleteMany.mockResolvedValue({ count: 0 })

      await expect(service.revokeSession('user-1', 'foreign')).rejects.toThrow(BadRequestException)
      expect(playbackSessions.revokeUser).not.toHaveBeenCalled()
    })
  })

  it('revokes every other session of the user but keeps the current one', async () => {
    prismaMock.userSession.deleteMany.mockResolvedValue({ count: 2 })

    await service.revokeOtherSessions('user-1', 'current')

    expect(prismaMock.userSession.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', access_token: { not: 'hashed-current' } },
    })
  })
})
