import { describe, expect, it, jest } from '@jest/globals'
import type { Redis } from 'ioredis'
import { SUPPORT_TURN_LOCK_SECONDS } from './support-limits'
import { acquireTurnLock } from './support-turn-lock'

type LockRedis = Pick<Redis, 'set' | 'eval'>

/** An in-memory Redis that honours SET NX and the compare-and-delete release script. */
function fakeRedis() {
  const values = new Map<string, string>()
  const set = jest.fn((key: string, value: string, ..._options: Array<string | number>) => {
    if (values.has(key)) return Promise.resolve(null)
    values.set(key, value)
    return Promise.resolve('OK')
  })
  const evalScript = jest.fn((_script: string, _keys: number, key: string, owner: string) => {
    if (values.get(key) !== owner) return Promise.resolve(0)
    values.delete(key)
    return Promise.resolve(1)
  })
  const redis = { set, eval: evalScript } as unknown as LockRedis
  return { redis, values, set }
}

describe('acquireTurnLock', () => {
  it('holds the conversation lock for a bounded time', async () => {
    const { redis, set } = fakeRedis()

    await acquireTurnLock(redis, 'c1')

    expect(set).toHaveBeenCalledWith(
      'bitrate:support:turn:c1',
      expect.any(String),
      'EX',
      SUPPORT_TURN_LOCK_SECONDS,
      'NX',
    )
  })

  it('refuses a second turn while the first one runs', async () => {
    const { redis } = fakeRedis()

    await expect(acquireTurnLock(redis, 'c1')).resolves.toEqual(expect.any(Function))
    await expect(acquireTurnLock(redis, 'c1')).resolves.toBeUndefined()
  })

  it('lets the next turn run once the first releases the lock', async () => {
    const { redis, values } = fakeRedis()
    const release = await acquireTurnLock(redis, 'c1')

    await release?.()

    expect(values.size).toBe(0)
    await expect(acquireTurnLock(redis, 'c1')).resolves.toEqual(expect.any(Function))
  })

  it('does not free a lock that another turn took over', async () => {
    const { redis, values } = fakeRedis()
    const release = await acquireTurnLock(redis, 'c1')
    values.set('bitrate:support:turn:c1', 'someone-else')

    await release?.()

    expect(values.get('bitrate:support:turn:c1')).toBe('someone-else')
  })
})
