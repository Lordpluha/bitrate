import { SESSION_COOKIE_NAMES } from '@bitrate/contracts'
import {
  isProtectedRoute,
  ROUTES,
  toPlayerCatalogPath,
  toPublicCatalogPath,
} from '@shared/routes'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

/** Same query string, so campaign parameters on a shared link survive the redirect. */
const redirectKeepingQuery = (request: NextRequest, pathname: string) =>
  NextResponse.redirect(
    new URL(`${pathname}${request.nextUrl.search}`, request.url),
  )

/**
 * Route guard for the web player.
 * Only the player needs a session. Without any session cookie an artist or album opens on its
 * public page and the rest of the player leads to login; everything outside the player is
 * public, so an unknown URL is a real 404. With a session, the public page opens in the player.
 * Signed-in users are intentionally *not* redirected away from the auth
 * pages — doing so loops forever once the access token expires but the cookie
 * is still present.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const accessToken = request.cookies.get(SESSION_COOKIE_NAMES.user.access)
  const refreshToken = request.cookies.get(SESSION_COOKIE_NAMES.user.refresh)
  const hasRecoverableSession = Boolean(accessToken || refreshToken)

  const twin = hasRecoverableSession
    ? toPlayerCatalogPath(pathname)
    : toPublicCatalogPath(pathname)
  if (twin) return redirectKeepingQuery(request, twin)

  if (!hasRecoverableSession && isProtectedRoute(pathname)) {
    return NextResponse.redirect(new URL(ROUTES.auth.login, request.url))
  }

  return NextResponse.next()
}

export const config = {
  /**
   * Everything not matched here bypasses the guard.
   *
   * `webmanifest`, `txt` and `xml` matter as much as the image extensions: a
   * browser fetches `/manifest.webmanifest` without credentials, so guarding it
   * answers with a redirect to the login page, the browser fails to parse that
   * as JSON, and the app silently stops being installable. Same for
   * `/robots.txt` and `/sitemap.xml`, which crawlers request anonymously.
   *
   * `monitoring` is Sentry's `tunnelRoute` from `next.config.ts`: the browser
   * posts events to it without a session, so guarding it answers the beacon
   * with a login redirect and every client-side error is lost in silence.
   */
  matcher: [
    '/((?!api|monitoring|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|webmanifest|txt|xml)$).*)',
  ],
}
