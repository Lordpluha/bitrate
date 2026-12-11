import { describe, expect, it, jest } from '@jest/globals'
import type { Redis } from 'ioredis'
import { RealtimePublisher } from './realtime-publisher'

describe('RealtimePublisher', () => {
  it('publishes the message as JSON on the channel', async () => {
    const publish = jest.fn(async (_channel: string, _message: string) => 1)
    const publisher = new RealtimePublisher({ publish } as unknown as Redis)

    await publisher.publish('realtime:x', { type: 'changed' })

    expect(publish).toHaveBeenCalledWith('realtime:x', '{"type":"changed"}')
  })

  it('never fails the caller when Redis is down', async () => {
    const publish = jest.fn(() => Promise.reject(new Error('ECONNREFUSED')))
    const publisher = new RealtimePublisher({ publish } as unknown as Redis)

    await expect(publisher.publish('realtime:x', {})).resolves.toBeUndefined()
  })
})
