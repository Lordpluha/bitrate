import { EventEmitter } from 'node:events'
import { describe, expect, it, jest } from '@jest/globals'
import type { Redis } from 'ioredis'
import { RealtimeHub } from './realtime-hub'

class FakeSubscriber extends EventEmitter {
  status = 'ready'
  subscribe = jest.fn(async (_channel: string) => 1)
  unsubscribe = jest.fn(async (_channel: string) => 0)
  quit = jest.fn(async () => 'OK')
  disconnect = jest.fn()
}

function setup() {
  const subscriber = new FakeSubscriber()
  const redis = { duplicate: jest.fn(() => subscriber) }
  const hub = new RealtimeHub(redis as unknown as Redis)
  return { hub, redis, subscriber }
}

describe('RealtimeHub', () => {
  it('opens no subscriber connection until someone listens', async () => {
    const { hub, redis } = setup()

    await hub.onApplicationShutdown()

    expect(redis.duplicate).not.toHaveBeenCalled()
  })

  it('delivers parsed messages to every listener of the channel', async () => {
    const { hub, subscriber } = setup()
    const first = jest.fn()
    const second = jest.fn()
    const other = jest.fn()
    await hub.subscribe('a', first)
    await hub.subscribe('a', second)
    await hub.subscribe('b', other)

    subscriber.emit('message', 'a', '{"n":1}')

    expect(first).toHaveBeenCalledWith({ n: 1 })
    expect(second).toHaveBeenCalledWith({ n: 1 })
    expect(other).not.toHaveBeenCalled()
  })

  it('subscribes to Redis once per channel and leaves only when the last listener goes', async () => {
    const { hub, subscriber } = setup()
    const stopFirst = await hub.subscribe('a', jest.fn())
    const stopSecond = await hub.subscribe('a', jest.fn())

    await stopFirst()
    expect(subscriber.subscribe).toHaveBeenCalledTimes(1)
    expect(subscriber.unsubscribe).not.toHaveBeenCalled()

    await stopSecond()
    expect(subscriber.unsubscribe).toHaveBeenCalledWith('a')
  })

  it('skips malformed messages without throwing', async () => {
    const { hub, subscriber } = setup()
    const listener = jest.fn()
    await hub.subscribe('a', listener)

    expect(() => subscriber.emit('message', 'a', 'not json')).not.toThrow()
    expect(listener).not.toHaveBeenCalled()
  })

  it('forgets the listener when subscribing fails, so the next attempt retries', async () => {
    const { hub, subscriber } = setup()
    subscriber.subscribe.mockRejectedValueOnce(new Error('down'))

    await expect(hub.subscribe('a', jest.fn())).rejects.toThrow('down')
    await hub.subscribe('a', jest.fn())

    expect(subscriber.subscribe).toHaveBeenCalledTimes(2)
  })

  it('closes the subscriber connection on shutdown', async () => {
    const { hub, subscriber } = setup()
    await hub.subscribe('a', jest.fn())

    await hub.onApplicationShutdown()

    expect(subscriber.quit).toHaveBeenCalled()
  })
})
