import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService, type JwtVerifyOptions } from '@nestjs/jwt'
import type { Request } from 'express'
import { z } from 'zod'
import type { Env } from '../config/env.schema.js'

/** The API's access cookie of a listener; `SESSION_COOKIE_NAMES.user.access` in apps/api. */
export const USER_ACCESS_COOKIE = 'user_access_token'

/** The API's error keys for the same failures. */
const ERRORS = {
  REQUIRED: 'errors.auth.access_token_required',
  INVALID: 'errors.auth.invalid_or_expired_token',
} as const

const userTokenSchema = z.object({ sub: z.uuid(), type: z.literal('user') })

type AuthenticatedRequest = Request & { userId: string }

/**
 * Admits a listener by the API's access token alone (ADR-0085). Sessions live in the API's
 * database, so a sign-out takes effect here only when the token expires.
 */
@Injectable()
export class UserAuthGuard implements CanActivate {
  /** Refresh tokens differ from access tokens only by lifetime, so the age limit keeps them out. */
  private readonly verifyOptions: JwtVerifyOptions

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService<Env, true>,
  ) {
    const maxAge = config.get('JWT_ACCESS_EXPIRES_IN', { infer: true })
    this.verifyOptions = { algorithms: ['HS256'], maxAge }
  }

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const token: unknown = request.cookies?.[USER_ACCESS_COOKIE]
    if (typeof token !== 'string' || !token) throw new UnauthorizedException(ERRORS.REQUIRED)
    request.userId = await this.verify(token)
    return true
  }

  private async verify(token: string) {
    try {
      return userTokenSchema.parse(await this.jwt.verifyAsync(token, this.verifyOptions)).sub
    } catch {
      throw new UnauthorizedException(ERRORS.INVALID)
    }
  }
}

/** Id of the listener `UserAuthGuard` admitted. */
export const CurrentUserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().userId,
)
