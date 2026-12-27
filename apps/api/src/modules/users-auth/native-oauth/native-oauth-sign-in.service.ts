import type { LoginResult } from '@common/auth.types'
import { PrismaService } from '@infra/prisma/prisma.service'
import { UNAUTHORIZED_ERRORS } from '@modules/auth-core'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { UserAuthService } from '../user-auth.service'
import { NativeOAuthCodeService } from './native-oauth-code.service'

/** What a native app sends back after the system browser returned it to the app. */
interface ExchangeInput {
  code: string
  codeVerifier: string
}

/**
 * Opens the session a native app's social sign-in earned. The app trades the one-time code it was
 * redirected with, plus its PKCE verifier, for the same result a password login gives: session
 * cookies, or the two-factor step when the account has it on.
 */
@Injectable()
export class NativeOAuthSignInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly codes: NativeOAuthCodeService,
    private readonly auth: UserAuthService,
  ) {}

  /** Redeems the code and signs its user in. A refused code or a deleted user is a 401. */
  async exchange({ code, codeVerifier }: ExchangeInput): Promise<LoginResult> {
    const userId = await this.codes.redeem({ code, verifier: codeVerifier })
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, twoFactorEnabled: true, deletedAt: true },
    })
    if (!user || user.deletedAt)
      throw new UnauthorizedException(UNAUTHORIZED_ERRORS.INVALID_OAUTH_CODE)
    return this.auth.signInVerified({
      id: user.id,
      username: user.username,
      twoFactorEnabled: user.twoFactorEnabled,
    })
  }
}
