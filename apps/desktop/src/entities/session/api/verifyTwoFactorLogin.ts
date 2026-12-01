import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

/**
 * The pending-login token lives in an HttpOnly cookie the API set at the first step, and the
 * server prefers it; the body field is required by validation, so a placeholder fills it.
 */
const PENDING_TOKEN_IN_COOKIE = 'pending-token-from-http-only-cookie'

/** Finishes a login that asked for a 6-digit authenticator code. */
export const verifyTwoFactorLogin = async (code: string) => {
  unwrap(
    await apiClient.POST('/api/v1/auth/2fa/verify-login', {
      body: { pendingToken: PENDING_TOKEN_IN_COOKIE, code },
    }),
  )
}
