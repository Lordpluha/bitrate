import { api } from '@/lib/api/client'
import { ensureOk } from '@/lib/api/ensure-ok'

import type { LogInResult } from './log-in'

type ExchangeInput = { code: string; codeVerifier: string }

/**
 * `POST /auth/oauth/exchange`: redeems the one-time code with the PKCE verifier. The app's own
 * request receives the session cookies (or the pending-2FA cookie), like a password login.
 */
export async function exchangeOAuthCode({ code, codeVerifier }: ExchangeInput): Promise<LogInResult> {
  const { data, response } = await api.POST('/api/v1/auth/oauth/exchange', {
    body: { code, codeVerifier },
  })
  ensureOk(response, 'Social sign-in failed')
  return data?.requires2fa ? { kind: 'two-factor' } : { kind: 'signed-in' }
}
