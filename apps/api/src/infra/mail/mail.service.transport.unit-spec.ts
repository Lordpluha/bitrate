import type { AppConfig } from '@common/config'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ConfigService } from '@nestjs/config'
import * as nodemailer from 'nodemailer'
import { MailService } from './mail.service'

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }))

type SmtpSettings = { host?: string; port?: number; user?: string; pass?: string }

const createTransport = jest.mocked(nodemailer.createTransport)
const sendMail = jest.fn<(message: Record<string, unknown>) => Promise<void>>(async () => undefined)

const makeConfig = (mail: SmtpSettings) =>
  ({
    get: jest.fn((key: string) => (key === 'mail' ? mail : undefined)),
    getOrThrow: jest.fn((key: string) => {
      if (key === 'web') {
        return { userHost: 'https://users.example.com', artistHost: 'https://artists.example.com' }
      }
      if (key === 'mail') return { from: 'security@example.com' }
      throw new Error(`Unexpected config key: ${key}`)
    }),
  }) as unknown as ConfigService<AppConfig>

const transportOptions = () => createTransport.mock.calls[0]?.[0]

describe('MailService SMTP transport', () => {
  beforeEach(() => {
    createTransport.mockReset()
    sendMail.mockClear()
    createTransport.mockReturnValue({ sendMail } as unknown as ReturnType<
      typeof nodemailer.createTransport
    >)
  })

  it('builds an authenticated transport from the configured host', () => {
    new MailService(makeConfig({ host: 'smtp.example.com', port: 587, user: 'u', pass: 'p' }))

    expect(transportOptions()).toEqual({
      host: 'smtp.example.com',
      port: 587,
      secure: false,
      auth: { user: 'u', pass: 'p' },
    })
  })

  it.each([465, 2465])('uses implicit TLS on port %i', (port) => {
    new MailService(makeConfig({ host: 'smtp.example.com', port }))

    expect(transportOptions()).toEqual({ host: 'smtp.example.com', port, secure: true })
  })

  it.each([
    { user: 'u', pass: undefined },
    { user: undefined, pass: 'p' },
  ])('omits auth unless both user and password are set (%o)', (credentials) => {
    new MailService(makeConfig({ host: 'smtp.example.com', port: 2587, ...credentials }))

    expect(transportOptions()).not.toHaveProperty('auth')
    expect(transportOptions()).toHaveProperty('secure', false)
  })

  it('delivers artist verification by email when SMTP is configured', () => {
    const service = new MailService(makeConfig({ host: 'smtp.example.com', port: 587 }))

    expect(service.getArtistVerificationDelivery()).toBe('email')
  })

  it('sends a password reset through the transport and logs the delivery', async () => {
    const service = new MailService(makeConfig({ host: 'smtp.example.com', port: 587 }))
    const logger = Reflect.get(service, 'logger') as { log: (...args: unknown[]) => void }
    const log = jest.spyOn(logger, 'log').mockImplementation(() => undefined)

    await service.sendPasswordReset('user@example.com', 'token', 'user', 'uk')

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ from: 'security@example.com', to: 'user@example.com' }),
    )
    expect(log).toHaveBeenCalledWith(expect.stringContaining('user@example.com'))
  })

  it('creates no transport when no SMTP host is configured', () => {
    const service = new MailService(makeConfig({}))

    expect(createTransport).not.toHaveBeenCalled()
    expect(service.getArtistVerificationDelivery()).toBe('unavailable')
  })
})
