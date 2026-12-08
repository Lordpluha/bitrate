import { createPkce } from '@/entities/session/lib/createPkce'
import { rememberSignInVerifier } from '@/entities/session/model/pendingSocialSignIn'
import { type SocialProvider, startSocialSignIn } from '@/shared/native/socialSignInCommand'

/**
 * Opens a Google or Facebook sign-in in the system browser: the verifier stays in this renderer
 * for the `bitrate://auth/callback` link, only its challenge goes to the native shell.
 */
export const beginSocialSignIn = async (provider: SocialProvider): Promise<void> => {
  const { verifier, challenge } = await createPkce()
  rememberSignInVerifier(verifier)
  await startSocialSignIn({ provider, codeChallenge: challenge })
}
