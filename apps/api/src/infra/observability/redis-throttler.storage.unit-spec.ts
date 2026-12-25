import { describe, expect, it, jest } from '@jest/globals'
import type { Redis } from 'ioredis'
import { RedisThrottlerStorage } from './redis-throttler.storage'

describe('RedisThrottlerStorage', () => {
  it('maps the atomic Redis result to Nest throttler units', async () => {
    const evalCommand = jest
      .fn<(...args: unknown[]) => Promise<unknown>>()
      .mockResolvedValue([11, 59_001, 1, 30_001])
    const storage = new RedisThrottlerStorage({ eval: evalCommand } as unknown as Redis)

    await expect(storage.increment('request-key', 60_000, 10, 30_000, 'default')).resolves.toEqual({
      totalHits: 11,
      timeToExpire: 60,
      isBlocked: true,
      timeToBlockExpire: 31,
    })
    expect(evalCommand).toHaveBeenCalledWith(
      expect.any(String),
      2,
      'bitrate:throttle:{request-key}:default:hits',
      'bitrate:throttle:{request-key}:default:block',
      60_000,
      10,
      30_000,
    )
  })

  it('fails closed on malformed Redis responses', async () => {
    const evalCommand = jest
      .fn<(...args: unknown[]) => Promise<unknown>>()
      .mockResolvedValue('invalid')
    const storage = new RedisThrottlerStorage({ eval: evalCommand } as unknown as Redis)

    await expect(storage.increment('request-key', 60_000, 10, 60_000, 'default')).rejects.toThrow(
      'Redis returned an invalid throttler result',
    )
  })
})

describe('RedisThrottlerStorage result validation', () => {
  const storageReturning = (result: unknown) => {
    const evalCommand = jest
      .fn<(...args: unknown[]) => Promise<unknown>>()
      .mockResolvedValue(result)
    return new RedisThrottlerStorage({ eval: evalCommand } as unknown as Redis)
  }
  const increment = (result: unknown) =>
    storageReturning(result).increment('request-key', 60_000, 10, 30_000, 'default')

  it('rejects an array result of the wrong length', async () => {
    await expect(increment([1, 1_000, 0])).rejects.toThrow(
      'Redis returned an invalid throttler result',
    )
  })

  it.each([0, 1, 2, 3])('rejects a non-numeric value at position %p', async (position) => {
    const result: unknown[] = [1, 1_000, 0, 0]
    result[position] = 'not-a-number'

    await expect(increment(result)).rejects.toThrow('Redis returned non-numeric throttler values')
  })

  it('reports an open window with no remaining block time', async () => {
    await expect(increment([3, -1_500, 0, 0])).resolves.toEqual({
      totalHits: 3,
      timeToExpire: 0,
      isBlocked: false,
      timeToBlockExpire: 0,
    })
  })
})
