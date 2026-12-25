import { vi } from 'vitest'

export const API_URL = 'https://api.test'
export const REFRESH_URL = `${API_URL}/api/v1/auth/refresh`
export const PLAYER_URL = `${API_URL}/api/v1/me/player`

/** One request the code under test sent through `fetch`. */
export type FetchCall = {
  url: string
  method: string
  input: RequestInfo | URL
  init: RequestInit | undefined
  /** How many earlier calls went to the same URL. */
  attempt: number
}

export type FetchResponder = (call: FetchCall) => Response | Promise<Response>

export const respond = (status: number) =>
  new Response(JSON.stringify({}), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

/** Replaces the global `fetch` with `responder` and records every call. */
export const stubFetch = (responder: FetchResponder) => {
  const calls: FetchCall[] = []
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : input.toString()
      const method =
        init?.method ?? (input instanceof Request ? input.method : 'GET')
      const attempt = calls.filter((call) => call.url === url).length
      const call = { url, method, input, init, attempt }
      calls.push(call)
      return responder(call)
    },
  )
  vi.stubGlobal('fetch', fetchMock)
  return calls
}

/** Calls that went to `url`. */
export const callsTo = (calls: FetchCall[], url: string) =>
  calls.filter((call) => call.url === url)

/** A browser window currently showing `pathname`; `href` records a redirect. */
export const stubWindowAt = (pathname: string) => {
  const location = { pathname, href: `https://player.test${pathname}` }
  vi.stubGlobal('window', { location })
  return location
}

/** Evaluates the client afresh, with no refresh in flight and the API URL set. */
export const loadFetchClient = async () => {
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_API_URL', `${API_URL}/`)
  return import('./fetchClient')
}

/** A first 401 on every non-refresh URL, success afterwards; refresh answers `refreshStatus`. */
export const expiredSession =
  (refreshStatus: number): FetchResponder =>
  (call) => {
    if (call.url === REFRESH_URL) return respond(refreshStatus)
    return respond(call.attempt === 0 ? 401 : 200)
  }
