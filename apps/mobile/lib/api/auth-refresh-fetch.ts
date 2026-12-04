/** Endpoints whose 401 means "wrong credentials", never "expired session". */
const NO_REFRESH_PATHS = ['/auth/refresh', '/auth/login', '/auth/registration', '/auth/2fa/verify-login']

type AuthRefreshDeps = {
  send: (request: Request) => Promise<Response>
  refresh: () => Promise<boolean>
  onExpired: () => void
}

/**
 * A `fetch` that renews the session once on a 401 and replays the original request; when the
 * refresh itself fails it reports the session as expired so the app can return to login.
 *
 * Not an openapi-fetch middleware: that requires a global `Response`, and Expo's native `fetch`
 * resolves with a class of its own, so every request would throw on a phone.
 */
export function createAuthRefreshFetch({ send, refresh, onExpired }: AuthRefreshDeps) {
  return async (request: Request): Promise<Response> => {
    const replay = request.clone()
    const response = await send(request)
    if (response.status !== 401) return response
    if (NO_REFRESH_PATHS.some((path) => request.url.includes(path))) return response

    if (await refresh()) return send(replay)

    onExpired()
    return response
  }
}
