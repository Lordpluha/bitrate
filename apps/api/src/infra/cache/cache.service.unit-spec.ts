import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { Redis } from 'ioredis'
import { CacheService } from './cache.service'

function buildRedis(status: string, store: Record<string, string> = {}) {
  const fake = {
    status,
    connect: jest.fn<() => Promise<void>>(async () => undefined),
    ping: jest.fn<() => Promise<string>>(async () => 'PONG'),
    quit: jest.fn<() => Promise<'OK'>>(async () => 'OK'),
    disconnect: jest.fn<() => void>(),
    get: jest.fn<(key: string) => Promise<string | null>>(async (key) => store[key] ?? null),
    incr: jest.fn<(key: string) => Promise<number>>(async () => 1),
    del: jest.fn<(key: string) => Promise<number>>(async () => 1),
  }
  return { fake, service: new CacheService(fake as unknown as Redis) }
}

describe('CacheService', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('onApplicationShutdown', () => {
    it('does nothing when the connection has already ended', async () => {
      const { fake, service } = buildRedis('end')
      await service.onApplicationShutdown()
      expect(fake.quit).not.toHaveBeenCalled()
      expect(fake.disconnect).not.toHaveBeenCalled()
    })

    it('quits an open connection gracefully', async () => {
      const { fake, service } = buildRedis('ready')
      await service.onApplicationShutdown()
      expect(fake.quit).toHaveBeenCalledTimes(1)
      expect(fake.disconnect).not.toHaveBeenCalled()
    })

    it('force-disconnects when quit fails', async () => {
      const { fake, service } = buildRedis('ready')
      fake.quit.mockRejectedValue(new Error('socket closed'))
      await expect(service.onApplicationShutdown()).resolves.toBeUndefined()
      expect(fake.disconnect).toHaveBeenCalledTimes(1)
    })
  })

  describe('ping', () => {
    it('connects a lazy client before pinging', async () => {
      const { fake, service } = buildRedis('wait')
      await expect(service.ping()).resolves.toBe(true)
      expect(fake.connect).toHaveBeenCalledTimes(1)
    })

    it('does not reconnect a ready client', async () => {
      const { fake, service } = buildRedis('ready')
      await expect(service.ping()).resolves.toBe(true)
      expect(fake.connect).not.toHaveBeenCalled()
    })

    it('reports false when Redis answers something other than PONG', async () => {
      const { fake, service } = buildRedis('ready')
      fake.ping.mockResolvedValue('LOADING')
      await expect(service.ping()).resolves.toBe(false)
    })
  })

  describe('invalidate', () => {
    it('bumps the namespace version', async () => {
      const { fake, service } = buildRedis('ready')
      await service.invalidate('tracks')
      expect(fake.incr).toHaveBeenCalledWith('tracks:version')
    })

    it('swallows and logs a Redis failure', async () => {
      const { fake, service } = buildRedis('ready')
      fake.incr.mockRejectedValue(new Error('redis down'))
      await expect(service.invalidate('tracks')).resolves.toBeUndefined()
      expect(Logger.prototype.warn).toHaveBeenCalledTimes(1)
    })
  })

  describe('del', () => {
    it('deletes the key of the current namespace version', async () => {
      const { fake, service } = buildRedis('ready', { 'tracks:version': '4' })
      await service.del('tracks', 't1')
      expect(fake.del).toHaveBeenCalledWith('tracks:v4:t1')
    })

    it('uses version 0 when the namespace was never invalidated', async () => {
      const { fake, service } = buildRedis('ready')
      await service.del('tracks', 't1')
      expect(fake.del).toHaveBeenCalledWith('tracks:v0:t1')
    })

    it('swallows and logs a Redis failure', async () => {
      const { fake, service } = buildRedis('ready')
      fake.get.mockRejectedValue(new Error('redis down'))
      await expect(service.del('tracks', 't1')).resolves.toBeUndefined()
      expect(Logger.prototype.warn).toHaveBeenCalledTimes(1)
    })
  })
})
