import type { AppConfig } from '@common/config'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { OAuthSignInError } from '@modules/auth-core'
import type { TokenService } from '@modules/tokens/token.service'
import type { ConfigService } from '@nestjs/config'
import type { Response } from 'express'
import type { NativeOAuthCodeService } from './native-oauth/native-oauth-code.service'
import type { OAuthService } from './oauth.service'
import { UsersOAuthController } from './users-oauth.controller'

const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
const APP = 'bitrate://auth/callback'

const makeOAuthService = () =>
  ({
    generateState: jest.fn().mockReturnValue('state'),
    getGoogleAuthUrl: jest.fn().mockReturnValue('https://accounts.google.test/auth'),
    getFacebookAuthUrl: jest.fn().mockReturnValue('https://facebook.test/auth'),
    handleGoogleCallback: jest.fn(),
    handleFacebookCallback: jest.fn(),
    resolveUser: jest.fn(),
  }) as unknown as jest.Mocked<OAuthService>

const makeTokens = () =>
  ({
    setAuthCookies: jest.fn(),
    clearAuthCookies: jest.fn(),
  }) as unknown as jest.Mocked<TokenService>

const makeCodes = () =>
  ({ issue: jest.fn(), redeem: jest.fn() }) as unknown as jest.Mocked<NativeOAuthCodeService>

const makeConfig = () =>
  ({
    getOrThrow: jest.fn().mockReturnValue({ userHost: 'https://users.example.com' }),
  }) as unknown as jest.Mocked<ConfigService<AppConfig>>

const makeResponse = () =>
  ({ cookie: jest.fn(), clearCookie: jest.fn(), redirect: jest.fn() }) as unknown as Response

const nativeRequest = (cookies: Record<string, string>) => ({ cookies }) as never

describe('UsersOAuthController for native apps', () => {
  let oauth: jest.Mocked<OAuthService>
  let tokens: jest.Mocked<TokenService>
  let codes: jest.Mocked<NativeOAuthCodeService>
  let controller: UsersOAuthController

  beforeEach(() => {
    oauth = makeOAuthService()
    tokens = makeTokens()
    codes = makeCodes()
    controller = new UsersOAuthController(oauth, tokens, makeConfig(), codes)
  })

  describe('start', () => {
    it('remembers the app PKCE challenge for the callback and goes to the provider', () => {
      const res = makeResponse()

      controller.googleAuth(res, 'true', undefined, 'native', CHALLENGE)

      expect(res.cookie).toHaveBeenCalledWith(
        'oauth_native',
        CHALLENGE,
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
      )
      expect(res.redirect).toHaveBeenCalledWith('https://accounts.google.test/auth')
    })

    it('carries the acceptance of a native start like a web one', () => {
      const res = makeResponse()

      controller.googleAuth(res, 'true', undefined, 'native', CHALLENGE)

      expect(res.cookie).toHaveBeenCalledWith('oauth_accept', 'legal', expect.anything())
      expect(res.cookie).toHaveBeenCalledWith('oauth_state', 'state', expect.anything())
    })

    it('treats a challenge without client=native as a web start', () => {
      const res = makeResponse()

      controller.googleAuth(res, 'true', undefined, undefined, CHALLENGE)

      expect(res.cookie).not.toHaveBeenCalledWith(
        'oauth_native',
        expect.anything(),
        expect.anything(),
      )
      expect(res.clearCookie).toHaveBeenCalledWith('oauth_native', expect.anything())
    })

    it('tells the app when its provider is not configured', () => {
      oauth.getFacebookAuthUrl.mockImplementation(() => {
        throw new OAuthSignInError('unavailable', 'not configured')
      })
      const res = makeResponse()

      controller.facebookAuth(res, 'true', undefined, 'native', CHALLENGE)

      expect(res.redirect).toHaveBeenCalledWith(`${APP}?error=oauth_unavailable`)
      expect(res.cookie).not.toHaveBeenCalled()
    })

    it('sends an app without a valid S256 challenge back to the app with an error', () => {
      const res = makeResponse()

      controller.facebookAuth(res, 'true', undefined, 'native', 'not-a-challenge')

      expect(res.redirect).toHaveBeenCalledWith(`${APP}?error=oauth_invalid_request`)
      expect(res.cookie).not.toHaveBeenCalled()
    })

    it('forgets an abandoned native start when the web starts a sign-in', () => {
      const res = makeResponse()

      controller.googleAuth(res, 'true')

      expect(res.clearCookie).toHaveBeenCalledWith('oauth_native', expect.anything())
    })
  })

  describe('callback', () => {
    const native = { oauth_state: 'state', oauth_native: CHALLENGE, oauth_accept: 'legal' }

    it('hands the app a one-time code instead of opening a session in the browser', async () => {
      oauth.resolveUser.mockResolvedValue({
        id: 'user-1',
        username: 'maya',
        twoFactorEnabled: false,
      })
      codes.issue.mockResolvedValue('one-time-code')
      const res = makeResponse()

      await controller.googleCallback('provider-code', 'state', nativeRequest(native), res)

      expect(oauth.resolveUser).toHaveBeenCalledWith('google', 'provider-code', {
        acceptLegal: true,
      })
      expect(oauth.handleGoogleCallback).not.toHaveBeenCalled()
      expect(codes.issue).toHaveBeenCalledWith({ userId: 'user-1', challenge: CHALLENGE })
      expect(tokens.setAuthCookies).not.toHaveBeenCalled()
      expect(res.clearCookie).toHaveBeenCalledWith('oauth_native', expect.anything())
      expect(res.redirect).toHaveBeenCalledWith(`${APP}?code=one-time-code`)
    })

    it('tells the app why a sign-in failed', async () => {
      oauth.resolveUser.mockRejectedValue(new OAuthSignInError('account_exists', 'exists'))
      const res = makeResponse()

      await controller.facebookCallback('provider-code', 'state', nativeRequest(native), res)

      expect(res.redirect).toHaveBeenCalledWith(`${APP}?error=oauth_account_exists`)
      expect(codes.issue).not.toHaveBeenCalled()
    })

    it('tells the app the user cancelled at the provider', async () => {
      const res = makeResponse()

      await controller.googleCallback(
        undefined,
        'state',
        nativeRequest(native),
        res,
        'access_denied',
      )

      expect(res.redirect).toHaveBeenCalledWith(`${APP}?error=oauth_cancelled`)
    })

    it('tells the app when the state does not match', async () => {
      const res = makeResponse()

      await controller.googleCallback('provider-code', 'other', nativeRequest(native), res)

      expect(res.redirect).toHaveBeenCalledWith(`${APP}?error=oauth_state_mismatch`)
      expect(oauth.resolveUser).not.toHaveBeenCalled()
    })
  })
})
