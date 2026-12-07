/**
 * The only place a native social sign-in returns to: the apps' own `bitrate://` scheme. It is a
 * constant, never taken from the request, so the flow cannot be pointed at another target.
 */
export const NATIVE_OAUTH_REDIRECT = 'bitrate://auth/callback'

/** A one-time code to redeem, or the `oauth_*` error code the sign-in failed with. */
export type NativeOAuthOutcome = { code: string } | { error: string }

/** Where the system browser goes when a native sign-in ends. */
export function nativeOAuthRedirect(outcome: NativeOAuthOutcome): string {
  const query = new URLSearchParams(
    'code' in outcome ? { code: outcome.code } : { error: outcome.error },
  )
  return `${NATIVE_OAUTH_REDIRECT}?${query}`
}
