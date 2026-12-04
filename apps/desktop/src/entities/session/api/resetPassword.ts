import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

export type ResetPasswordInput = {
  token: string
  password: string
}

/** Sets a new password with the token from the reset email. */
export const resetPassword = async ({ token, password }: ResetPasswordInput) => {
  unwrap(await apiClient.POST('/api/v1/auth/reset-password', { body: { token, password } }))
}
