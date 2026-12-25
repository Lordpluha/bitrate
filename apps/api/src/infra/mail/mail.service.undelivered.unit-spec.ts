import type { AppConfig } from '@common/config'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import { MailService } from './mail.service'

const makeConfig = (mail: { logTokens: boolean } | undefined) =>
  ({
    get: jest.fn((key: string) => (key === 'mail' ? mail : undefined)),
    getOrThrow: jest.fn((key: string) => {
      if (key === 'web') {
        return { userHost: 'https://users.example.com', artistHost: 'https://artists.example.com' }
      }
      throw new Error(`Unexpected config key: ${key}`)
    }),
  }) as unknown as ConfigService<AppConfig>

const spyWarn = (service: MailService) => {
  const logger = Reflect.get(service, 'logger') as { warn: (...args: unknown[]) => void }
  return jest.spyOn(logger, 'warn').mockImplementation(() => undefined)
}

describe('MailService without SMTP', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('warns at startup that transactional emails cannot be delivered', () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)

    new MailService(makeConfig({ logTokens: false }))

    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('logs the password-reset link in development instead of sending it', async () => {
    const service = new MailService(makeConfig({ logTokens: true }))
    const warn = spyWarn(service)

    await expect(service.sendPasswordReset('user@example.com', 'a b', 'user')).resolves.toBe(
      undefined,
    )

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('https://users.example.com/auth/reset-password?token=a%20b'),
    )
  })

  it('logs the artist verification link in development', async () => {
    const service = new MailService(makeConfig({ logTokens: true }))
    const warn = spyWarn(service)

    await service.sendArtistEmailVerification('a@example.com', 'tok', 'artist')

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'https://artists.example.com/verify-email?token=tok&email=a%40example.com',
      ),
    )
    expect(JSON.stringify(warn.mock.calls)).not.toContain('code:')
  })

  it('never logs the artist code when development logging is off', async () => {
    const service = new MailService(makeConfig({ logTokens: false }))
    const warn = spyWarn(service)

    await service.sendArtistEmailVerification('a@example.com', 'tok', 'artist', 'en', '012345')

    expect(warn).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(warn.mock.calls)).not.toContain('012345')
  })

  it('tolerates a missing mail config section', async () => {
    const service = new MailService(makeConfig(undefined))
    const warn = spyWarn(service)

    expect(service.getArtistVerificationDelivery()).toBe('unavailable')
    await expect(service.sendEmailVerification('u@example.com', 'tok', 'user')).resolves.toBe(
      undefined,
    )
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('not configured'), {
      to: 'u@example.com',
    })
  })
})
