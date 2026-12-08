import {
  clearOAuthAcceptCookie,
  clearOAuthStateCookie,
  OAUTH_STATE_COOKIE,
  readOAuthAcceptance,
} from '@common/auth-cookies'
import { type AppConfig, AUTH_ROUTE_THROTTLE } from '@common/config'
import { clearOAuthNativeCookie, readOAuthNativeChallenge } from '@common/oauth-native-cookie'
import { type OAuthProvider, oauthErrorCode } from '@modules/auth-core'
import { Controller, Get, Logger, Query, Req, Res } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import { TokenService } from '../tokens/token.service'
import {
  OAuthFacebookCallbackSwagger,
  OAuthFacebookSwagger,
  OAuthGoogleCallbackSwagger,
  OAuthGoogleSwagger,
} from './decorators'
import { finishWebSignIn } from './finish-web-sign-in'
import { NativeOAuthCodeService } from './native-oauth/native-oauth-code.service'
import { nativeOAuthRedirect } from './native-oauth/native-oauth-redirect'
import { oauthFailureRedirect } from './native-oauth/oauth-failure-redirect'
import { type ListenerAcceptance, type OAuthStartQuery } from './native-oauth/oauth-start-query'
import { startListenerOAuth } from './native-oauth/start-listener-oauth'
import { OAuthService } from './oauth.service'

/** What the provider sent back besides the state: a code, or an error when the user backed out. */
type OAuthCallback = { code?: string; providerError?: string }

/**
 * Handles the listener-facing social sign-in round trips. The web ends with session cookies in the
 * browser; a native app ends with a one-time code on `bitrate://auth/callback`, which it redeems at
 * `POST auth/oauth/exchange` with its PKCE verifier (see `NativeOAuthController`).
 */
@ApiTags('Users Auth')
@Throttle(AUTH_ROUTE_THROTTLE)
@Controller({ path: 'auth/oauth', version: '1' })
export class UsersOAuthController {
  private readonly logger = new Logger(UsersOAuthController.name)

  constructor(
    private oauthService: OAuthService,
    private tokenService: TokenService,
    private config: ConfigService<AppConfig>,
    private nativeCodes: NativeOAuthCodeService,
  ) {}

  /** Starts a Google sign-in. */
  @OAuthGoogleSwagger()
  @Get('google')
  googleAuth(
    @Res() res: Response,
    @Query('acceptLegal') acceptLegal?: string,
    @Query('restoreAccount') restoreAccount?: string,
    @Query('client') client?: string,
    @Query('codeChallenge') codeChallenge?: string,
  ) {
    return this.startOAuth(res, { acceptLegal, restoreAccount, client, codeChallenge }, (state) =>
      this.oauthService.getGoogleAuthUrl(state),
    )
  }

  /** Finishes a Google sign-in. */
  @OAuthGoogleCallbackSwagger()
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response,
    @Query('error') providerError?: string,
  ) {
    return await this.completeOAuth(req, res, state, { code, providerError }, 'google')
  }

  /** Starts a Facebook sign-in. */
  @OAuthFacebookSwagger()
  @Get('facebook')
  facebookAuth(
    @Res() res: Response,
    @Query('acceptLegal') acceptLegal?: string,
    @Query('restoreAccount') restoreAccount?: string,
    @Query('client') client?: string,
    @Query('codeChallenge') codeChallenge?: string,
  ) {
    return this.startOAuth(res, { acceptLegal, restoreAccount, client, codeChallenge }, (state) =>
      this.oauthService.getFacebookAuthUrl(state),
    )
  }

  /** Finishes a Facebook sign-in. */
  @OAuthFacebookCallbackSwagger()
  @Get('facebook/callback')
  async facebookCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response,
    @Query('error') providerError?: string,
  ) {
    return await this.completeOAuth(req, res, state, { code, providerError }, 'facebook')
  }

  /** Issues a fresh CSRF state and sends the browser to the provider. */
  private startOAuth(
    res: Response,
    start: OAuthStartQuery,
    buildAuthUrl: (state: string) => string,
  ) {
    const state = this.oauthService.generateState()
    const fail = (err: unknown, isNative: boolean) => this.fail(res, err, isNative)
    return startListenerOAuth({ res, start, state, buildAuthUrl, fail })
  }

  /**
   * Verifies the echoed OAuth state before exchanging the authorization code.
   *
   * A mismatch means the callback did not come from the browser that started the flow, so it is
   * refused rather than exchanged. A callback without a code means the user backed out at the
   * provider. Every failure ends on the login page, or in the app, with an `?error=` code, never
   * as an error body.
   */
  private async completeOAuth(
    req: Request,
    res: Response,
    state: string,
    callback: OAuthCallback,
    provider: OAuthProvider,
  ) {
    const challenge = readOAuthNativeChallenge(req.cookies)
    clearOAuthNativeCookie(res)

    if (!state || state !== req.cookies?.[OAUTH_STATE_COOKIE]) {
      return this.redirectFailure(res, 'oauth_state_mismatch', Boolean(challenge))
    }
    clearOAuthStateCookie(res)
    const { acceptLegal, restoreAccount } = readOAuthAcceptance(req.cookies)
    const acceptance: ListenerAcceptance = {
      acceptLegal,
      ...(restoreAccount ? { restoreAccount } : {}),
    }
    clearOAuthAcceptCookie(res)

    if (callback.providerError || !callback.code) {
      return this.redirectFailure(res, 'oauth_cancelled', Boolean(challenge))
    }

    try {
      if (challenge) {
        const user = await this.oauthService.resolveUser(provider, callback.code, acceptance)
        const code = await this.nativeCodes.issue({ userId: user.id, challenge })
        return res.redirect(nativeOAuthRedirect({ code }))
      }
      const result = await this.webSignIn(provider, callback.code, acceptance)
      const userHost = this.config.getOrThrow('web').userHost
      return finishWebSignIn({ res, result, tokenService: this.tokenService, userHost })
    } catch (err) {
      return this.fail(res, err, Boolean(challenge))
    }
  }

  private webSignIn(provider: OAuthProvider, code: string, acceptance: ListenerAcceptance) {
    return provider === 'google'
      ? this.oauthService.handleGoogleCallback(code, acceptance)
      : this.oauthService.handleFacebookCallback(code, acceptance)
  }

  /** Sends the browser to the failure's code; unexpected failures are logged. */
  private fail(res: Response, err: unknown, isNative: boolean) {
    const code = oauthErrorCode(err)
    if (code === 'oauth_failed') this.logger.error('Social sign-in failed', err)
    return this.redirectFailure(res, code, isNative)
  }

  private redirectFailure(res: Response, code: string, isNative: boolean) {
    const userHost = this.config.getOrThrow('web').userHost
    return res.redirect(oauthFailureRedirect({ code, isNative, userHost }))
  }
}
