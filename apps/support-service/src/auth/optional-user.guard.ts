import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService, type JwtVerifyOptions } from '@nestjs/jwt'
import type { Request } from 'express'
import { z } from 'zod'
import type { Env } from '../config/env.schema.js'

/** The API's access cookie of a listener; `SESSION_COOKIE_NAMES.user.access` in apps/api. */
export const USER_ACCESS_COOKIE = 'user_access_token'

const userTokenSchema = z.object({ sub: z.uuid(), type: z.literal('user') })

type MaybeAuthenticatedRequest = Request & { userId?: string }

/**
 * Names the listener when the API's access token is valid, and lets everyone else in as a guest.
 * Sessions live in the API's database, so a sign-out takes effect here when the token expires
 * (ADR-0085).
 */
@Injectable()
export class OptionalUserGuard implements CanActivate {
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
    const request = context.switchToHttp().getRequest<MaybeAuthenticatedRequest>()
    const token: unknown = request.cookies?.[USER_ACCESS_COOKIE]
    if (typeof token === 'string' && token) {
      const userId = await this.userOf(token)
      if (userId) request.userId = userId
    }
    return true
  }

  private async userOf(token: string) {
    try {
      return userTokenSchema.parse(await this.jwt.verifyAsync(token, this.verifyOptions)).sub
    } catch {
      return undefined
    }
  }
}

/** Id of the signed-in listener, or undefined for a guest. */
export const OptionalUserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<MaybeAuthenticatedRequest>().userId,
)
