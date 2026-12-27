import { createHash } from 'node:crypto'
import { describe, expect, it } from '@jest/globals'
import { UnauthorizedException } from '@nestjs/common'
import type Redis from 'ioredis'
import { NativeOAuthCodeService } from './native-oauth-code.service'

const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
const CHALLENGE = createHash('sha256').update(VERIFIER).digest('base64url')

/** Just the two Redis commands the store uses, with the TTL it asked for. */
const fakeRedis = () => {
  const values = new Map<string, string>()
  const ttls = new Map<string, number>()
  const redis = {
    set: (key: string, value: string, _mode: 'EX', seconds: number) => {
      values.set(key, value)
      ttls.set(key, seconds)
      return Promise.resolve('OK')
    },
    getdel: (key: string) => {
      const value = values.get(key) ?? null
      values.delete(key)
      return Promise.resolve(value)
    },
  }
  return { redis: redis as unknown as Redis, values, ttls }
}

describe('NativeOAuthCodeService', () => {
  it('trades a fresh code and the matching verifier for the user once', async () => {
    const { redis } = fakeRedis()
    const store = new NativeOAuthCodeService(redis)

    const code = await store.issue({ userId: 'user-1', challenge: CHALLENGE })

    await expect(store.redeem({ code, verifier: VERIFIER })).resolves.toBe('user-1')
    await expect(store.redeem({ code, verifier: VERIFIER })).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })

  it('keeps a code for a minute and stores only its hash', async () => {
    const { redis, values, ttls } = fakeRedis()
    const store = new NativeOAuthCodeService(redis)

    const code = await store.issue({ userId: 'user-1', challenge: CHALLENGE })

    const [key] = [...values.keys()]
    expect(key).not.toContain(code)
    expect(ttls.get(key ?? '')).toBe(60)
    expect(code).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })

  it('burns the code when the verifier is wrong, so it cannot be guessed at', async () => {
    const { redis } = fakeRedis()
    const store = new NativeOAuthCodeService(redis)
    const code = await store.issue({ userId: 'user-1', challenge: CHALLENGE })

    await expect(
      store.redeem({ code, verifier: `${VERIFIER.slice(0, -1)}A` }),
    ).rejects.toBeInstanceOf(UnauthorizedException)
    await expect(store.redeem({ code, verifier: VERIFIER })).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })

  it('refuses a code it never issued', async () => {
    const { redis } = fakeRedis()
    const store = new NativeOAuthCodeService(redis)

    await expect(store.redeem({ code: 'a'.repeat(43), verifier: VERIFIER })).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })
})
