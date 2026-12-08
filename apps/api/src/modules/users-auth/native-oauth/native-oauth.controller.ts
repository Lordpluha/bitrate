import { setPendingTwoFactorCookie } from '@common/auth-cookies'
import { AUTH_ROUTE_THROTTLE } from '@common/config'
import { TokenService } from '@modules/tokens/token.service'
import { Body, Controller, HttpCode, Post, Res } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { Response } from 'express'
import { ZodValidationPipe } from 'nestjs-zod'
import { NativeOAuthExchangeSwagger } from '../decorators'
import { NativeOAuthExchangeDto, NativeOAuthExchangeSchema } from '../dtos'
import { NativeOAuthSignInService } from './native-oauth-sign-in.service'

/**
 * The native half of listener social sign-in: a desktop or mobile app redeems the one-time code
 * the browser brought back to `bitrate://auth/callback`. The app's own request receives the
 * cookies, so the session lands in the app's cookie store, not the system browser's.
 */
@ApiTags('Users Auth')
@Throttle(AUTH_ROUTE_THROTTLE)
@Controller({ path: 'auth/oauth', version: '1' })
export class NativeOAuthController {
  constructor(
    private readonly signIn: NativeOAuthSignInService,
    private readonly tokenService: TokenService,
  ) {}

  /** Trades the code and PKCE verifier for session cookies, or for the 2FA step. */
  @NativeOAuthExchangeSwagger()
  @HttpCode(200)
  @Post('exchange')
  async exchange(
    @Body(new ZodValidationPipe(NativeOAuthExchangeSchema)) dto: NativeOAuthExchangeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.signIn.exchange({ code: dto.code, codeVerifier: dto.codeVerifier })
    if ('requires2fa' in result) {
      setPendingTwoFactorCookie(res, result.pendingToken)
      return { requires2fa: true }
    }
    this.tokenService.setAuthCookies(res, 'user', result.access_token, result.refresh_token)
  }
}
