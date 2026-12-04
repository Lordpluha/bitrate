import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

/** Emails a reset link; the API answers the same whether or not the address has an account. */
export const requestPasswordReset = async (email: string) => {
  unwrap(await apiClient.POST('/api/v1/auth/forgot-password', { body: { email } }))
}
