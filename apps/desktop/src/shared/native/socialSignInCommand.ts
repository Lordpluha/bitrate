import { invoke } from '@tauri-apps/api/core'

/** The providers the native shell can start a sign-in with. */
export type SocialProvider = 'google' | 'facebook'

export type StartSocialSignInInput = {
  provider: SocialProvider
  /** The S256 PKCE challenge; the verifier stays in the renderer. */
  codeChallenge: string
}

/**
 * Asks the native shell (`src-tauri/src/social_sign_in`) to open the API's sign-in start in the
 * system browser. It rejects with a technical message for the log when the shell refuses or
 * cannot open the browser; screens show their own translated text.
 */
export const startSocialSignIn = async ({
  provider,
  codeChallenge,
}: StartSocialSignInInput): Promise<void> => {
  await invoke('start_social_sign_in', { provider, codeChallenge })
}
