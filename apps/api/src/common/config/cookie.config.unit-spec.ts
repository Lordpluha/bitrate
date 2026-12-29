import { afterEach, describe, expect, it } from '@jest/globals'
import { cookieConfig } from './cookie.config'

describe('cookieConfig', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('issues secure http-only session cookies on the shared domain in production', () => {
    process.env.NODE_ENV = 'production'
    process.env.COOKIE_DOMAIN = '.bitrate.example'

    expect(cookieConfig()).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
      domain: '.bitrate.example',
    })
  })

  it('keeps cookies host-only and non-secure for local development', () => {
    process.env.NODE_ENV = 'development'
    delete process.env.COOKIE_DOMAIN

    const config = cookieConfig()

    expect(config).toEqual({ httpOnly: true, sameSite: 'lax', secure: false, path: '/' })
    expect(config).not.toHaveProperty('domain')
  })
})
