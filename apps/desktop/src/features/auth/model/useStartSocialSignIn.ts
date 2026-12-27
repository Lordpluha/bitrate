import { useMutation } from '@tanstack/react-query'
import { beginSocialSignIn } from './beginSocialSignIn'

/**
 * Starts a Google or Facebook sign-in in the system browser. Succeeding here only means the
 * browser opened; the session arrives later through `bitrate://auth/callback`.
 */
export const useStartSocialSignIn = () =>
  useMutation({ mutationFn: beginSocialSignIn, meta: { silent: true } })
