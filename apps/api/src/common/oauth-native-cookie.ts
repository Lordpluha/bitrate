import type { Response } from 'express'

/** Marks a social sign-in a native app started; its value is the app's PKCE challenge. */
const OAUTH_NATIVE_COOKIE = 'oauth_native'

/** As long as the CSRF state: one provider round trip. */
const OAUTH_NATIVE_MAX_AGE_MS = 5 * 60 * 1000

/**
 * Production serves the API over HTTPS only. `httpOnly` and `secure` are written as literal keys
 * at each call, as in `auth-cookies.ts`: spreading a shared options object hides them from static
 * cookie-hardening analysis.
 */
const isProductionEnv = (): boolean => process.env.NODE_ENV === 'production'

/**
 * Remembers across the provider round trip that a native app started this sign-in, and with which
 * PKCE challenge. The app's system browser keeps it; the app itself never sees it.
 */
export function setOAuthNativeCookie(res: Response, challenge: string): void {
  res.cookie(OAUTH_NATIVE_COOKIE, challenge, {
    httpOnly: true,
    secure: isProductionEnv(),
    sameSite: 'lax',
    path: '/',
    maxAge: OAUTH_NATIVE_MAX_AGE_MS,
  })
}

/** The PKCE challenge of a native start, or undefined for a web sign-in. */
export function readOAuthNativeChallenge(
  cookies: Record<string, unknown> | undefined,
): string | undefined {
  const value = cookies?.[OAUTH_NATIVE_COOKIE]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/** Drops the native marker once the callback consumed it, or when the web starts a sign-in. */
export function clearOAuthNativeCookie(res: Response): void {
  res.clearCookie(OAUTH_NATIVE_COOKIE, {
    httpOnly: true,
    secure: isProductionEnv(),
    sameSite: 'lax',
    path: '/',
  })
}
