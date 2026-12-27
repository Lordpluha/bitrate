import { createHash, randomBytes } from 'node:crypto'
import { REDIS_CLIENT } from '@infra/cache/cache.constants'
import { pkceMatches, UNAUTHORIZED_ERRORS } from '@modules/auth-core'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import type Redis from 'ioredis'
import { z } from 'zod'

/** Long enough for the browser to hand the code back to the app, too short to be worth stealing. */
const CODE_TTL_SECONDS = 60

/** 32 random bytes, 43 characters of base64url. */
const CODE_BYTES = 32

const KEY_PREFIX = 'oauth:native-code:'

const storedSchema = z.object({ userId: z.string().min(1), challenge: z.string().min(1) })

/** Who signed in at the provider, and the PKCE challenge the app started the flow with. */
interface IssueInput {
  userId: string
  challenge: string
}

/** The code the app received and the verifier only it holds. */
interface RedeemInput {
  code: string
  verifier: string
}

/** The code is kept only as its hash, so a Redis dump does not hand out sign-ins. */
const keyOf = (code: string) => `${KEY_PREFIX}${createHash('sha256').update(code).digest('hex')}`

const rejected = () => new UnauthorizedException(UNAUTHORIZED_ERRORS.INVALID_OAUTH_CODE)

/**
 * One-time codes that carry a finished social sign-in from the system browser back into a native
 * app. A code is bound to the app's PKCE challenge and lives for a minute; redeeming it deletes it
 * first, so a wrong verifier burns it too and a stolen code is worthless without the verifier.
 */
@Injectable()
export class NativeOAuthCodeService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  /** Stores the sign-in under a fresh code and returns the code for the app redirect. */
  async issue({ userId, challenge }: IssueInput): Promise<string> {
    const code = randomBytes(CODE_BYTES).toString('base64url')
    await this.redis.set(keyOf(code), JSON.stringify({ userId, challenge }), 'EX', CODE_TTL_SECONDS)
    return code
  }

  /** Consumes the code and returns its user id when the verifier matches its challenge. */
  async redeem({ code, verifier }: RedeemInput): Promise<string> {
    const raw = await this.redis.getdel(keyOf(code))
    if (!raw) throw rejected()
    const stored = storedSchema.safeParse(JSON.parse(raw))
    if (!(stored.success && pkceMatches({ verifier, challenge: stored.data.challenge }))) {
      throw rejected()
    }
    return stored.data.userId
  }
}
