import { afterEach, describe, expect, it, jest } from '@jest/globals'
import type { Response } from 'express'
import {
  clearOAuthNativeCookie,
  readOAuthNativeChallenge,
  setOAuthNativeCookie,
} from './oauth-native-cookie'

const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'

const makeResponse = () =>
  ({ cookie: jest.fn(), clearCookie: jest.fn() }) as unknown as jest.Mocked<Response>

describe('oauth native cookie', () => {
  const env = process.env.NODE_ENV
  afterEach(() => {
    process.env.NODE_ENV = env
  })

  it('keeps the challenge for one five-minute round trip, out of reach of scripts', () => {
    process.env.NODE_ENV = 'test'
    const res = makeResponse()

    setOAuthNativeCookie(res, CHALLENGE)

    expect(res.cookie).toHaveBeenCalledWith('oauth_native', CHALLENGE, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 300_000,
    })
  })

  it('is sent only over HTTPS in production', () => {
    process.env.NODE_ENV = 'production'
    const res = makeResponse()

    setOAuthNativeCookie(res, CHALLENGE)
    clearOAuthNativeCookie(res)

    expect(res.cookie).toHaveBeenCalledWith(
      'oauth_native',
      CHALLENGE,
      expect.objectContaining({ secure: true }),
    )
    expect(res.clearCookie).toHaveBeenCalledWith('oauth_native', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    })
  })

  it('clears with the scope it was set with', () => {
    process.env.NODE_ENV = 'test'
    const res = makeResponse()

    clearOAuthNativeCookie(res)

    expect(res.clearCookie).toHaveBeenCalledWith('oauth_native', {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
    })
  })

  it('reads the challenge of a native start', () => {
    expect(readOAuthNativeChallenge({ oauth_native: CHALLENGE })).toBe(CHALLENGE)
  })

  it.each([
    ['no cookies', undefined],
    ['no native cookie', { oauth_state: 'state' }],
    ['an empty value', { oauth_native: '' }],
    ['a value that is not a string', { oauth_native: ['a', 'b'] }],
  ])('reads a web sign-in from %s', (_label, cookies) => {
    expect(readOAuthNativeChallenge(cookies)).toBeUndefined()
  })
})
