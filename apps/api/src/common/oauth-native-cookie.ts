import type { Response } from 'express'

/** Marks a social sign-in a native app started; its value is the app's PKCE challenge. */
export const OAUTH_NATIVE_COOKIE = 'oauth_native'

/** As long as the CSRF state: one provider round trip. */
const OAUTH_NATIVE_MAX_AGE_MS = 5 * 60 * 1000

/** Same scope for setting and clearing, or the browser keeps the cookie. */
const scope = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
})

/**
 * Remembers across the provider round trip that a native app started this sign-in, and with which
 * PKCE challenge. The app's system browser keeps it; the app itself never sees it.
 */
export function setOAuthNativeCookie(res: Response, challenge: string): void {
  res.cookie(OAUTH_NATIVE_COOKIE, challenge, { ...scope(), maxAge: OAUTH_NATIVE_MAX_AGE_MS })
}

/** The PKCE challenge of a native start, or undefined for a web sign-in. */
export function readOAuthNativeChallenge(
  cookies: Record<string, string> | undefined,
): string | undefined {
  const value = cookies?.[OAUTH_NATIVE_COOKIE]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/** Drops the native marker once the callback consumed it, or when the web starts a sign-in. */
export function clearOAuthNativeCookie(res: Response): void {
  res.clearCookie(OAUTH_NATIVE_COOKIE, scope())
}
