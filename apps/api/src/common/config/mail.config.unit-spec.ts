import { afterEach, describe, expect, it } from '@jest/globals'
import { mailConfig } from './mail.config'

const MAIL_KEYS = [
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'EMAIL_FROM',
  'DEV_MAIL_LOG_TOKENS',
]

describe('mailConfig', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('reads the SMTP settings from the environment', () => {
    process.env.SMTP_HOST = 'smtp.example.test'
    process.env.SMTP_PORT = '2525'
    process.env.SMTP_USER = 'mailer'
    process.env.SMTP_PASS = 'test-password'
    process.env.EMAIL_FROM = 'noreply@example.test'
    process.env.DEV_MAIL_LOG_TOKENS = 'true'

    expect(mailConfig()).toEqual({
      host: 'smtp.example.test',
      port: 2525,
      user: 'mailer',
      pass: 'test-password',
      from: 'noreply@example.test',
      logTokens: true,
    })
  })

  it('defaults to the submission port and keeps tokens out of the logs', () => {
    for (const key of MAIL_KEYS) delete process.env[key]

    expect(mailConfig()).toMatchObject({ port: 587, logTokens: false })
  })

  it('logs tokens only for the exact value "true"', () => {
    process.env.DEV_MAIL_LOG_TOKENS = 'yes'

    expect(mailConfig().logTokens).toBe(false)
  })
})
