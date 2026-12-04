import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

/** Confirms an address with the token from the verification email. */
export const verifyEmail = async (token: string) => {
  unwrap(await apiClient.POST('/api/v1/auth/verify-email', { body: { token } }))
}
