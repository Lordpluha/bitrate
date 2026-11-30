import type { Middleware } from 'openapi-fetch'
import { refreshSession } from './refreshSession'
import { notifySessionExpired } from './sessionExpiry'

/** Endpoints whose 401 is an answer, not an expired session; refreshing on them would loop. */
const AUTH_ENDPOINTS = [
  '/api/v1/auth/refresh',
  '/api/v1/auth/login',
  '/api/v1/auth/registration',
  '/api/v1/auth/2fa/verify-login',
]

const isAuthEndpoint = (url: string) =>
  AUTH_ENDPOINTS.some((endpoint) => new URL(url).pathname === endpoint)

/** Copies of outgoing requests, kept so a request can be replayed after a refresh. */
const pending = new WeakMap<Request, Request>()

/**
 * On a 401, renews the session once and replays the request. When renewal fails the app is
 * told the session expired, and the original 401 is passed on to the caller.
 */
export const sessionRefreshMiddleware: Middleware = {
  onRequest({ request }) {
    pending.set(request, request.clone())
    return request
  },
  async onResponse({ request, response }) {
    const replay = pending.get(request)
    pending.delete(request)
    if (response.status !== 401 || isAuthEndpoint(request.url)) return response

    if (replay && (await refreshSession())) return fetch(replay)

    notifySessionExpired()
    return response
  },
}
