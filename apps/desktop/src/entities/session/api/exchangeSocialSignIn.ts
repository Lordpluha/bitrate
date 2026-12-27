import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import type { LoginOutcome } from './login'

export type ExchangeSocialSignInInput = {
  /** The one-time code the API sent to `bitrate://auth/callback`. */
  code: string
  /** The verifier whose challenge started this sign-in. */
  codeVerifier: string
}

/** An empty body means the session cookies are set; `requires2fa` means a code comes next. */
const exchangeAnswerSchema = z.object({ requires2fa: z.literal(true) }).nullish()

/**
 * Redeems a social sign-in's one-time code through the loopback origin, so the session cookies
 * land in the app like a password login's. An unknown, used or expired code rejects with 401.
 */
export const exchangeSocialSignIn = async ({
  code,
  codeVerifier,
}: ExchangeSocialSignInInput): Promise<LoginOutcome> => {
  const answer = parseResult(
    await apiClient.POST('/api/v1/auth/oauth/exchange', { body: { code, codeVerifier } }),
    exchangeAnswerSchema,
  )
  return answer?.requires2fa ? 'needs-2fa' : 'signed-in'
}
