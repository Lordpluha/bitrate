import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

/** Sends the verification email again. */
export const resendVerificationEmail = async (email: string) => {
  unwrap(await apiClient.POST('/api/v1/auth/verify-email/resend', { body: { email } }))
}
