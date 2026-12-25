import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistSessionsService } from './artist-sessions.service'
import { ARTIST_AUTH_ERRORS } from './errors'

const makeTokenServiceMock = () =>
  ({
    hashToken: jest.fn((raw: string) => `hash:${raw}`),
  }) as unknown as jest.Mocked<TokenService>

const CREATED_AT = new Date('2030-01-01T10:00:00.000Z')
const LAST_USED_AT = new Date('2030-01-02T10:00:00.000Z')
const EXPIRES_AT = new Date('2030-02-01T10:00:00.000Z')

/** A row as the listing query selects it. */
const listedRow = (id: string, accessTokenHash: string) => ({
  id,
  userAgent: 'Firefox',
  createdAt: CREATED_AT,
  lastUsedAt: LAST_USED_AT,
  expiresAt: EXPIRES_AT,
  access_token: accessTokenHash,
})

describe('ArtistSessionsService', () => {
  let service: ArtistSessionsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new ArtistSessionsService(prisma, makeTokenServiceMock())
  })

  describe('list', () => {
    it('queries only the artist’s unexpired sessions, most recently used first', async () => {
      prisma.artistSession.findMany.mockResolvedValue([] as never)

      await service.list('artist-1', 'access')

      expect(prisma.artistSession.findMany).toHaveBeenCalledWith({
        where: { artistId: 'artist-1', expiresAt: { gt: expect.any(Date) } },
        orderBy: [{ lastUsedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        take: 50,
        select: {
          id: true,
          userAgent: true,
          createdAt: true,
          lastUsedAt: true,
          expiresAt: true,
          access_token: true,
        },
      })
    })

    it('marks the requesting session as current and never exposes token hashes', async () => {
      prisma.artistSession.findMany.mockResolvedValue([
        listedRow('session-current', 'hash:access'),
        listedRow('session-other', 'hash:other'),
      ] as never)

      await expect(service.list('artist-1', 'access')).resolves.toEqual([
        {
          id: 'session-current',
          userAgent: 'Firefox',
          createdAt: CREATED_AT,
          lastUsedAt: LAST_USED_AT,
          expiresAt: EXPIRES_AT,
          current: true,
        },
        {
          id: 'session-other',
          userAgent: 'Firefox',
          createdAt: CREATED_AT,
          lastUsedAt: LAST_USED_AT,
          expiresAt: EXPIRES_AT,
          current: false,
        },
      ])
    })
  })

  describe('revoke', () => {
    it('deletes another session of the artist and keeps the current one', async () => {
      prisma.artistSession.deleteMany.mockResolvedValue({ count: 1 })

      await expect(service.revoke('artist-1', 'session-2', 'access')).resolves.toBeUndefined()

      expect(prisma.artistSession.deleteMany).toHaveBeenCalledWith({
        where: { id: 'session-2', artistId: 'artist-1', NOT: { access_token: 'hash:access' } },
      })
      expect(prisma.artistSession.findFirst).not.toHaveBeenCalled()
    })

    it('refuses to revoke the session making the request', async () => {
      prisma.artistSession.deleteMany.mockResolvedValue({ count: 0 })
      prisma.artistSession.findFirst.mockResolvedValue({ id: 'session-1' } as never)

      await expect(service.revoke('artist-1', 'session-1', 'access')).rejects.toThrow(
        new ConflictException(ARTIST_AUTH_ERRORS.SESSION_IS_CURRENT),
      )
      expect(prisma.artistSession.findFirst).toHaveBeenCalledWith({
        where: { id: 'session-1', artistId: 'artist-1', access_token: 'hash:access' },
        select: { id: true },
      })
    })

    it('reports a session that is not the artist’s as not found', async () => {
      prisma.artistSession.deleteMany.mockResolvedValue({ count: 0 })
      prisma.artistSession.findFirst.mockResolvedValue(null)

      await expect(service.revoke('artist-1', 'foreign', 'access')).rejects.toThrow(
        new NotFoundException(ARTIST_AUTH_ERRORS.SESSION_NOT_FOUND),
      )
    })
  })

  describe('revokeOthers', () => {
    it('deletes every other session of the artist and reports how many', async () => {
      prisma.artistSession.deleteMany.mockResolvedValue({ count: 3 })

      await expect(service.revokeOthers('artist-1', 'access')).resolves.toEqual({ revoked: 3 })
      expect(prisma.artistSession.deleteMany).toHaveBeenCalledWith({
        where: { artistId: 'artist-1', NOT: { access_token: 'hash:access' } },
      })
    })
  })
})
