import { setOAuthAcceptCookie, setOAuthStateCookie } from '@common/auth-cookies'
import { clearOAuthNativeCookie, setOAuthNativeCookie } from '@common/oauth-native-cookie'
import { isPkceChallenge } from '@modules/auth-core'
import type { Response } from 'express'
import { nativeOAuthRedirect } from './native-oauth-redirect'
import { acceptanceOf, type OAuthStartQuery } from './oauth-start-query'

/** One start request and how to build the provider URL for it. */
interface StartInput {
  res: Response
  start: OAuthStartQuery
  /** A fresh CSRF state the callback must echo back. */
  state: string
  buildAuthUrl: (state: string) => string
  /** Reports a provider that cannot start, in the app or on the web login page. */
  fail: (err: unknown, isNative: boolean) => unknown
}

/**
 * Sends the browser to the provider. What the listener accepted, and for a native app its PKCE
 * challenge, travel in cookies because the provider round trip drops every query parameter. A web
 * start drops any native marker an abandoned app sign-in left behind, so it cannot hijack this one.
 */
export function startListenerOAuth({ res, start, state, buildAuthUrl, fail }: StartInput) {
  const isNative = start.client === 'native'
  if (isNative && !isPkceChallenge(start.codeChallenge)) {
    return res.redirect(nativeOAuthRedirect({ error: 'oauth_invalid_request' }))
  }
  let authUrl: string
  try {
    authUrl = buildAuthUrl(state)
  } catch (err) {
    return fail(err, isNative)
  }
  setOAuthStateCookie(res, state)
  setOAuthAcceptCookie(res, acceptanceOf(start))
  if (isNative && start.codeChallenge) setOAuthNativeCookie(res, start.codeChallenge)
  else clearOAuthNativeCookie(res)
  return res.redirect(authUrl)
}
