import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ForbiddenException } from '@nestjs/common'
import { PlaybackAbuseError, recentTracksKey } from './playback-abuse'
import { PlaybackSessionService } from './playback-session.service'

const SECRET = 'test-secret-at-least-32-characters-long'
const NOW = new Date('2026-11-10T12:00:00Z').getTime()

/** A scripted Redis: plain keys and sets in memory, the rest answered per test. */
const createRedis = () => {
  const keys = new Set<string>()
  const sets = new Map<string, Set<string>>()
  const ttls = new Map<string, number>()
  return {
    ttls,
    zremrangebyscore: jest.fn(async () => 0),
    zscore: jest.fn(async (_key: string, _member: string): Promise<string | null> => null),
    zcard: jest.fn(async () => 0),
    zrange: jest.fn(async (): Promise<string[]> => []),
    zadd: jest.fn(async () => 1),
    hset: jest.fn((key: string) => {
      keys.add(key)
      return Promise.resolve(1)
    }),
    hsetnx: jest.fn(async () => 1),
    hincrby: jest.fn(async (_key: string, _field: string, by: number) => by),
    hget: jest.fn(async (): Promise<string | null> => null),
    eval: jest.fn(async (): Promise<unknown> => 0),
    exists: jest.fn(async (key: string) => (keys.has(key) || sets.has(key) ? 1 : 0)),
    expire: jest.fn((key: string, seconds: number) => {
      ttls.set(key, seconds)
      return Promise.resolve(1)
    }),
    ttl: jest.fn(async (key: string) => ttls.get(key) ?? -1),
    sadd: jest.fn((key: string, member: string) => {
      sets.set(key, (sets.get(key) ?? new Set<string>()).add(member))
      return Promise.resolve(1)
    }),
    smembers: jest.fn(async (key: string) => [...(sets.get(key) ?? [])]),
    del: jest.fn((...deleted: string[]) => {
      for (const key of deleted) {
        keys.delete(key)
        sets.delete(key)
      }
      return Promise.resolve(deleted.length)
    }),
  }
}

describe('PlaybackSessionService edge cases', () => {
  let redis: ReturnType<typeof createRedis>
  let metrics: { recordPlaybackSessionDegraded: jest.Mock; recordPlaybackAbuse: jest.Mock }
  let service: PlaybackSessionService

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    redis = createRedis()
    metrics = { recordPlaybackSessionDegraded: jest.fn(), recordPlaybackAbuse: jest.fn() }
    const config = { getOrThrow: () => SECRET }
    service = new PlaybackSessionService(redis as never, config as never, metrics as never)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const open = (userId = 'user-1', trackId = 'track-1', durationMs = 180_000) =>
    service.open({ userId, trackId, durationMs })

  const blocked = async () => {
    const error = await open().catch((caught: unknown) => caught)
    if (!(error instanceof PlaybackAbuseError)) throw new Error('expected a PlaybackAbuseError')
    return error
  }

  describe('open', () => {
    it('expires the token when the track plus 15 minutes have passed', async () => {
      const { expiresAt } = await open()

      expect(expiresAt).toBe(Math.floor(NOW / 1000) + 180 + 15 * 60)
    })

    it('keeps the listener’s session list as long as their longest session', async () => {
      await open('user-1', 'track-1', 3_600_000)
      await open('user-1', 'track-2', 60_000)

      expect(redis.ttls.get('playback:user:user-1')).toBe(3600 + 15 * 60)
    })

    it('extends the listener’s session list for a longer session', async () => {
      await open('user-1', 'track-1', 60_000)
      await open('user-1', 'track-2', 3_600_000)

      expect(redis.ttls.get('playback:user:user-1')).toBe(3600 + 15 * 60)
    })

    it('revokes only the sessions of the listener asked for', async () => {
      await open('user-1')
      const other = await open('user-2')

      await service.revokeUser('user-1')

      await expect(service.authorize(other.token, 'track-1')).resolves.toMatchObject({
        userId: 'user-2',
        degraded: false,
      })
    })
  })

  describe('suspicious activity', () => {
    it('forgets recent tracks once the ten-minute window has passed', async () => {
      await open()

      expect(redis.ttls.get(recentTracksKey('user-1'))).toBe(600)
    })

    it('lets a blocked listener retry when their oldest track leaves the window', async () => {
      redis.zcard.mockResolvedValue(120)
      redis.zrange.mockResolvedValue(['track-old'])
      redis.zscore.mockImplementation(async (_key, member) =>
        member === 'track-old' ? String(NOW - 5 * 60_000) : null,
      )

      expect((await blocked()).retryAfterSeconds).toBe(300)
    })

    it('asks for at least one second when the oldest track is about to leave', async () => {
      redis.zcard.mockResolvedValue(120)
      redis.zrange.mockResolvedValue(['track-old'])
      redis.zscore.mockImplementation(async (_key, member) =>
        member === 'track-old' ? String(NOW - 10 * 60_000) : null,
      )

      expect((await blocked()).retryAfterSeconds).toBe(1)
    })

    it('flags the listener on exactly the 41st distinct track', async () => {
      redis.zcard.mockResolvedValue(40)

      await open()

      expect(metrics.recordPlaybackAbuse).toHaveBeenCalledWith('suspicious')
    })

    it('does not flag again past the 41st distinct track', async () => {
      redis.zcard.mockResolvedValue(42)

      await open()

      expect(metrics.recordPlaybackAbuse).not.toHaveBeenCalled()
    })
  })

  describe('charge', () => {
    const gone = { sessionId: 'gone', userId: 'user-1', trackId: 'track-1', degraded: false }

    it('charges nothing, not even a session check, for a request without audio', async () => {
      await expect(service.charge(gone, 0)).resolves.toBeUndefined()
      await expect(service.charge(gone, -1)).resolves.toBeUndefined()
    })

    it('paces a degraded session in memory without consulting Redis', async () => {
      await expect(service.charge({ ...gone, degraded: true }, 10_000)).resolves.toBeUndefined()
      expect(redis.exists).not.toHaveBeenCalled()
    })

    it('ends a session whose budget expired and lost its clock', async () => {
      const session = await service.authorize((await open()).token, 'track-1')

      await expect(service.charge(session, 10_000)).rejects.toThrow(ForbiddenException)
    })

    it('falls back to memory when Redis answers the listener bucket with garbage', async () => {
      const session = await service.authorize((await open()).token, 'track-1')
      redis.hget.mockResolvedValue(String(NOW))
      redis.eval.mockResolvedValue('not a number')

      await expect(service.charge(session, 10_000)).resolves.toBeUndefined()
      expect(metrics.recordPlaybackSessionDegraded).toHaveBeenCalledWith('charge')
    })
  })
})
