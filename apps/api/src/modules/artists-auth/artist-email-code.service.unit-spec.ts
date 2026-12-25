import type { AppConfig } from '@common/config'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException, HttpStatus } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Redis } from 'ioredis'
import { mockDeep } from 'jest-mock-extended'
import { ArtistEmailCodeService } from './artist-email-code.service'
import { ARTIST_AUTH_ERRORS } from './errors'

const TEN_MINUTES = 600
const ONE_DAY = 86_400

describe('ArtistEmailCodeService', () => {
  let redis: ReturnType<typeof mockDeep<Redis>>
  let service: ArtistEmailCodeService

  /** The arguments of the n-th script call, after the script source itself. */
  const evalArgs = (call: number): unknown[] => {
    const args: unknown[] = redis.eval.mock.calls[call] ?? []
    return args.slice(1)
  }

  beforeEach(() => {
    redis = mockDeep<Redis>()
    redis.eval.mockResolvedValue(1 as never)
    const config = new ConfigService<AppConfig>({ JWT_SECRET: 'unit-test-secret' })
    service = new ArtistEmailCodeService(redis, config)
  })

  describe('issue', () => {
    it('returns a six-digit code and stores its keyed hash for ten minutes', async () => {
      const code = await service.issue('artist-1')

      expect(code).toMatch(/^\d{6}$/)
      const [keyCount, key, hash, ttl] = evalArgs(0)
      expect(keyCount).toBe(1)
      expect(key).toBe('artist-email-code:artist-1')
      expect(hash).toMatch(/^[0-9a-f]{64}$/)
      expect(ttl).toBe(TEN_MINUTES)
    })

    it('stores a hash that a later consume of the same code presents', async () => {
      const code = await service.issue('artist-1')
      await service.consume('artist-1', code)
      await service.consume('artist-1', code === '000000' ? '000001' : '000000')

      const issuedHash = evalArgs(0)[2]
      expect(evalArgs(1)[4]).toBe(issuedHash)
      expect(evalArgs(2)[4]).not.toBe(issuedHash)
    })

    it('binds the hash to the artist, so one code differs between artists', async () => {
      await service.consume('artist-1', '123456')
      await service.consume('artist-2', '123456')

      expect(evalArgs(0)[4]).not.toBe(evalArgs(1)[4])
    })
  })

  describe('consume', () => {
    it('passes the code, failure keys and attempt budgets to the script', async () => {
      await expect(service.consume('artist-1', '123456')).resolves.toBeUndefined()

      expect(evalArgs(0)).toEqual([
        2,
        'artist-email-code:artist-1',
        'artist-email-code-failures:artist-1',
        expect.stringMatching(/^[0-9a-f]{64}$/),
        5,
        20,
        ONE_DAY,
      ])
    })

    it.each([0, 2])('rejects the code when the script returns %s', async (result) => {
      redis.eval.mockResolvedValue(result as never)

      const failure = service.consume('artist-1', '123456')
      await expect(failure).rejects.toBeInstanceOf(BadRequestException)
      await expect(failure).rejects.toThrow(ARTIST_AUTH_ERRORS.INVALID_VERIFICATION_CODE)
    })
  })

  describe('reserveResend', () => {
    it('reserves a one-minute cooldown keyed by the address hash, never the address', async () => {
      redis.set.mockResolvedValue('OK' as never)

      await expect(service.reserveResend('artist@example.com')).resolves.toBeUndefined()
      const args: unknown[] = redis.set.mock.calls[0] ?? []
      const [key, , expiryMode, seconds, condition] = args
      expect(key).toMatch(/^artist-email-resend:[0-9a-f]{64}$/)
      expect(expiryMode).toBe('EX')
      expect(seconds).toBe(60)
      expect(condition).toBe('NX')
    })

    it('answers 429 while the address is still cooling down', async () => {
      redis.set.mockResolvedValue(null as never)

      const failure = service.reserveResend('artist@example.com')
      await expect(failure).rejects.toMatchObject({
        status: HttpStatus.TOO_MANY_REQUESTS,
        message: ARTIST_AUTH_ERRORS.VERIFICATION_CODE_COOLDOWN,
      })
    })
  })
})
