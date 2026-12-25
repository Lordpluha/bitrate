import { api } from '@/lib/api/client'
import { ensureOk } from '@/lib/api/ensure-ok'

/**
 * The API reads the pending token from its httpOnly cookie first and falls back to the body, which
 * the contract requires to be non-empty; this stands in for the token the app never sees.
 */
const PENDING_TOKEN_IN_COOKIE = 'pending-token-from-http-only-cookie'

export type VerifyTwoFactorInput = { code: string }

/** `POST /auth/2fa/verify-login`: trades the pending-token cookie and a TOTP code for session cookies. */
export async function verifyTwoFactor({ code }: VerifyTwoFactorInput): Promise<void> {
  const { response } = await api.POST('/api/v1/auth/2fa/verify-login', {
    body: { pendingToken: PENDING_TOKEN_IN_COOKIE, code },
  })
  ensureOk(response, 'Invalid or expired 2FA code')
}
