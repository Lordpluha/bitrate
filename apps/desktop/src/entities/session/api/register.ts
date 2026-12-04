import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

export type RegisterInput = {
  username: string
  email: string
  password: string
}

/**
 * Creates an account. No session starts: the listener confirms the email first, then logs in.
 * Accepting the legal terms is the form's precondition, so it is always sent as accepted.
 */
export const register = async ({ username, email, password }: RegisterInput) => {
  unwrap(
    await apiClient.POST('/api/v1/auth/registration', {
      body: { username, email, password, acceptLegal: true },
    }),
  )
}
