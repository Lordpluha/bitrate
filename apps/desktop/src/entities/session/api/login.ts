import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'

export type LoginInput = {
  email: string
  password: string
}

/** What a correct password leads to: a session, or a second step with the 2FA code. */
export type LoginOutcome = 'signed-in' | 'needs-2fa'

/** An empty body means the session cookies are set; `requires2fa` means a code comes next. */
const loginAnswerSchema = z.object({ requires2fa: z.literal(true) }).nullish()

/** Signs in with email and password. Wrong credentials reject with the API's 401. */
export const login = async ({ email, password }: LoginInput): Promise<LoginOutcome> => {
  const answer = parseResult(
    await apiClient.POST('/api/v1/auth/login', { body: { email, password } }),
    loginAnswerSchema,
  )
  return answer?.requires2fa ? 'needs-2fa' : 'signed-in'
}
