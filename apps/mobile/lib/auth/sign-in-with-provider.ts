import * as WebBrowser from 'expo-web-browser'

import { createPkce } from './create-pkce'
import { exchangeOAuthCode } from './exchange-oauth-code'
import { oauthStartUrl, type SocialProvider } from './oauth-start-url'
import { readOAuthCallback } from './read-oauth-callback'

/** The only redirect the API uses for native sign-ins; the app's `bitrate` scheme catches it. */
export const NATIVE_OAUTH_REDIRECT = 'bitrate://auth/callback'

/** How a social sign-in ended; `failed` carries the API's `oauth_*` code. */
export type SocialSignInResult =
  | { kind: 'signed-in' }
  | { kind: 'two-factor' }
  | { kind: 'cancelled' }
  | { kind: 'failed'; error: string }

type SignInInput = { provider: SocialProvider }

/**
 * Runs a social sign-in in the system browser (Custom Tabs on Android) and brings it home: the API
 * returns to `bitrate://auth/callback` with a one-time code, which the app redeems with the PKCE
 * verifier it kept in memory. The browser's cookies never matter; the app's request gets the session.
 */
export async function signInWithProvider({ provider }: SignInInput): Promise<SocialSignInResult> {
  const { verifier, challenge } = await createPkce()
  const session = await WebBrowser.openAuthSessionAsync(
    oauthStartUrl({ provider, challenge }),
    NATIVE_OAUTH_REDIRECT,
  )
  if (session.type !== 'success') return { kind: 'cancelled' }

  const callback = readOAuthCallback(session.url)
  if (callback.kind === 'error') {
    return callback.error === 'oauth_cancelled'
      ? { kind: 'cancelled' }
      : { kind: 'failed', error: callback.error }
  }
  return exchangeOAuthCode({ code: callback.code, codeVerifier: verifier })
}
