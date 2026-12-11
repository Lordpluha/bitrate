import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { Request, Response } from 'express'
import type { RealtimeHub, RealtimeListener } from '../realtime-hub'
import { serveChannelStream } from './serve-channel-stream'

function setup() {
  let listener: RealtimeListener = () => undefined
  const unsubscribe = jest.fn(async () => undefined)
  const hub = {
    subscribe: jest.fn((_channel: string, next: RealtimeListener) => {
      listener = next
      return Promise.resolve(unsubscribe)
    }),
  }
  const req = Object.assign(new EventEmitter(), { destroyed: false })
  const frames: string[] = []
  const res = {
    writableEnded: false,
    status: jest.fn(),
    setHeader: jest.fn(),
    flushHeaders: jest.fn(),
    write: jest.fn((frame: string) => frames.push(frame)),
    end: jest.fn(() => {
      res.writableEnded = true
    }),
  }
  const serve = (stream: Parameters<typeof serveChannelStream>[3]) =>
    serveChannelStream(
      hub as unknown as RealtimeHub,
      req as unknown as Request,
      res as unknown as Response,
      stream,
      1_000,
    )
  return { hub, req, res, frames, unsubscribe, serve, publish: (m: unknown) => listener(m) }
}

const flush = () => new Promise((resolve) => setImmediate(resolve))

describe('serveChannelStream', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('subscribes before opening, then sends the snapshot and each message in order', async () => {
    const t = setup()
    await t.serve({
      channel: 'c',
      open: async () => 'snapshot\n\n',
      frame: async (m) => `frame ${JSON.stringify(m)}\n\n`,
    })
    t.publish(1)
    t.publish(2)
    await flush()

    expect(t.hub.subscribe).toHaveBeenCalledWith('c', expect.any(Function))
    expect(t.res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream; charset=utf-8')
    expect(t.frames).toEqual(['retry: 5000\n\n', 'snapshot\n\n', 'frame 1\n\n', 'frame 2\n\n'])
  })

  it('keeps a message published while subscribing behind the snapshot', async () => {
    const t = setup()
    t.hub.subscribe.mockImplementationOnce((_channel, next) => {
      next('early')
      return Promise.resolve(t.unsubscribe)
    })
    await t.serve({ channel: 'c', open: async () => 'snapshot', frame: async (m) => String(m) })
    await flush()

    expect(t.frames.slice(1)).toEqual(['snapshot', 'early'])
  })

  it('rebuilds once more after a burst when coalescing, not once per message', async () => {
    const t = setup()
    const frame = jest.fn(async () => 'feed')
    await t.serve({ channel: 'c', open: async () => 'snapshot', frame, coalesce: true })
    await flush()
    // The first message starts a rebuild; the rest arrive meanwhile and share one more.
    for (const message of [1, 2, 3, 4, 5]) t.publish(message)
    await flush()

    expect(frame).toHaveBeenCalledTimes(2)
  })

  it('skips a frame that fails to build and keeps streaming', async () => {
    const t = setup()
    await t.serve({
      channel: 'c',
      open: async () => 'snapshot',
      frame: (m) =>
        m === 'bad' ? Promise.reject(new Error('db down')) : Promise.resolve(String(m)),
    })
    t.publish('bad')
    t.publish('good')
    await flush()

    expect(t.frames.slice(1)).toEqual(['snapshot', 'good'])
  })

  it('sends a heartbeat comment while idle', async () => {
    const t = setup()
    await t.serve({ channel: 'c', open: async () => 'snapshot', frame: async () => undefined })
    await flush()

    jest.advanceTimersByTime(1_000)

    expect(t.frames.at(-1)).toBe(': keep-alive\n\n')
  })

  it('unsubscribes, stops the heartbeat and ends the response when the client leaves', async () => {
    const t = setup()
    await t.serve({ channel: 'c', open: async () => 'snapshot', frame: async () => 'x' })
    await flush()

    t.req.emit('close')
    jest.advanceTimersByTime(5_000)
    t.publish(1)
    await flush()

    expect(t.unsubscribe).toHaveBeenCalled()
    expect(t.res.end).toHaveBeenCalled()
    expect(t.frames).toEqual(['retry: 5000\n\n', 'snapshot'])
  })

  it('never opens the stream for a client that left while subscribing', async () => {
    const t = setup()
    t.req.destroyed = true

    await t.serve({ channel: 'c', open: async () => 'snapshot', frame: async () => 'x' })

    expect(t.unsubscribe).toHaveBeenCalled()
    expect(t.res.flushHeaders).not.toHaveBeenCalled()
  })

  it('lets a subscribe failure surface as an ordinary error', async () => {
    const t = setup()
    t.hub.subscribe.mockRejectedValueOnce(new Error('redis down'))

    await expect(
      t.serve({ channel: 'c', open: async () => 's', frame: async () => 'x' }),
    ).rejects.toThrow('redis down')
    expect(t.res.flushHeaders).not.toHaveBeenCalled()
  })
})
