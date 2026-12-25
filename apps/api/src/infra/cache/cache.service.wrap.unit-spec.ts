import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Redis } from 'ioredis'
import { CacheService } from './cache.service'

type Store = Record<string, string>

function buildRedis(store: Store) {
  const get = jest.fn<(key: string) => Promise<string | null>>(async (key) => store[key] ?? null)
  const set = jest.fn<(key: string, value: string, mode: string, ttl: number) => Promise<'OK'>>(
    async () => 'OK',
  )
  return { redis: { get, set } as unknown as Redis, get, set }
}

describe('CacheService.wrap', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('returns the cached value of the current namespace version without calling fn', async () => {
    const { redis, set } = buildRedis({
      'tracks:version': '3',
      'tracks:v3:t1': JSON.stringify({ id: 't1' }),
      'tracks:v0:t1': JSON.stringify({ id: 'stale' }),
    })
    const fn = jest.fn(async () => ({ id: 'fresh' }))

    const value = await new CacheService(redis).wrap('tracks', 't1', 60, fn)

    expect(value).toEqual({ id: 't1' })
    expect(fn).not.toHaveBeenCalled()
    expect(set).not.toHaveBeenCalled()
  })

  it('on a miss computes the value and stores it under version 0 with the TTL', async () => {
    const { redis, set } = buildRedis({})
    const fn = jest.fn(async () => ({ id: 'fresh' }))

    const value = await new CacheService(redis).wrap('tracks', 't1', 120, fn)

    expect(value).toEqual({ id: 'fresh' })
    expect(fn).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenCalledWith('tracks:v0:t1', JSON.stringify({ id: 'fresh' }), 'EX', 120)
  })

  it('stores a miss under the current namespace version', async () => {
    const { redis, set } = buildRedis({ 'tracks:version': '7' })

    await new CacheService(redis).wrap('tracks', 't1', 30, async () => 42)

    expect(set).toHaveBeenCalledWith('tracks:v7:t1', '42', 'EX', 30)
  })

  it('falls back to fn without writing when the cache read fails', async () => {
    const { redis, get, set } = buildRedis({})
    get.mockRejectedValue(new Error('redis down'))

    const value = await new CacheService(redis).wrap('tracks', 't1', 60, async () => 'fresh')

    expect(value).toBe('fresh')
    expect(set).not.toHaveBeenCalled()
    expect(Logger.prototype.warn).toHaveBeenCalledTimes(1)
  })

  it('still returns the computed value when the cache write fails', async () => {
    const { redis, set } = buildRedis({})
    set.mockRejectedValue(new Error('redis down'))

    const value = await new CacheService(redis).wrap('tracks', 't1', 60, async () => 'fresh')

    expect(value).toBe('fresh')
    expect(Logger.prototype.warn).toHaveBeenCalledTimes(1)
  })

  it('propagates an error thrown by fn', async () => {
    const { redis } = buildRedis({})
    const failure = new Error('db down')

    await expect(
      new CacheService(redis).wrap('tracks', 't1', 60, async () => Promise.reject(failure)),
    ).rejects.toBe(failure)
  })
})
