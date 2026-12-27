import type { LoginResult } from '@common/auth.types'
import { setPendingTwoFactorCookie } from '@common/auth-cookies'
import type { TokenService } from '@modules/tokens/token.service'
import type { Response } from 'express'

/** A finished listener social sign-in on the web, and where the web app lives. */
interface FinishInput {
  res: Response
  result: LoginResult
  tokenService: TokenService
  userHost: string
}

/** Opens the listener session in the browser, or sends it to the 2FA step first. */
export function finishWebSignIn({ res, result, tokenService, userHost }: FinishInput) {
  if ('requires2fa' in result) {
    setPendingTwoFactorCookie(res, result.pendingToken)
    return res.redirect(`${userHost}/login/2fa`)
  }
  tokenService.setAuthCookies(res, 'user', result.access_token, result.refresh_token)
  return res.redirect(userHost)
}
