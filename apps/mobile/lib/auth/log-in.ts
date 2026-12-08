import type { ApiSchemas } from '@bitrate/contracts'

import { api } from '@/lib/api/client'
import { ensureOk } from '@/lib/api/ensure-ok'

export type LogInInput = ApiSchemas['UserLoginDto']

/**
 * Either the cookies are set, or the account needs its second factor first. The pending token
 * for that step is an httpOnly cookie in the native store, never part of the response body.
 */
export type LogInResult = { kind: 'signed-in' } | { kind: 'two-factor' }

/** `POST /auth/login`. Throws `ApiRequestError` (401 = wrong credentials, 429 = rate limited). */
export async function logIn(input: LogInInput): Promise<LogInResult> {
  const { data, response } = await api.POST('/api/v1/auth/login', { body: input })
  ensureOk(response, 'Sign-in failed')
  return data?.requires2fa ? { kind: 'two-factor' } : { kind: 'signed-in' }
}
