import * as Linking from 'expo-linking'

/** What the API put on `bitrate://auth/callback`. */
export type OAuthCallback = { kind: 'code'; code: string } | { kind: 'error'; error: string }

/** The `?code=` to redeem, or the `?error=` the sign-in failed with (`oauth_failed` if neither). */
export function readOAuthCallback(url: string): OAuthCallback {
  const { queryParams } = Linking.parse(url)
  const code = queryParams?.code
  if (typeof code === 'string' && code.length > 0) return { kind: 'code', code }
  const error = queryParams?.error
  return { kind: 'error', error: typeof error === 'string' && error ? error : 'oauth_failed' }
}
