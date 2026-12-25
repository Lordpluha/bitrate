import { describe, expect, it, jest } from '@jest/globals'
import { checkContactRate } from './check-contact-rate'

function redisAt(count: number) {
  return {
    incr: jest.fn(async (_key: string) => count),
    expire: jest.fn(async (_key: string, _seconds: number) => 1),
  }
}

describe('checkContactRate windows', () => {
  it('counts per contact in one-minute windows', async () => {
    const redis = redisAt(1)

    await checkContactRate(redis, 'telegram', '42', 125_000)
    await checkContactRate(redis, 'telegram', '42', 179_999)
    await checkContactRate(redis, 'telegram', '42', 180_000)

    expect(redis.incr.mock.calls.map(([key]) => key)).toEqual([
      'bitrate:support:contact:telegram:42:2',
      'bitrate:support:contact:telegram:42:2',
      'bitrate:support:contact:telegram:42:3',
    ])
  })

  it('sets the expiry only when the window starts', async () => {
    const redis = redisAt(2)

    await expect(checkContactRate(redis, 'telegram', '42', 0)).resolves.toBe('allow')
    expect(redis.expire).not.toHaveBeenCalled()
  })
})
