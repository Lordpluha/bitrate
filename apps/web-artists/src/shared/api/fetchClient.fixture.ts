import { type Mock, vi } from 'vitest'

export const apiOrigin = 'https://api.test'

export type FetchMock = Mock<
  (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
>

/** Replaces the network, then loads a fresh client that captures the replacement. */
export async function loadFetchClient(...responses: Response[]) {
  const fetchMock: FetchMock = vi.fn()
  for (const response of responses) fetchMock.mockResolvedValueOnce(response)
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('VITE_API_URL', `${apiOrigin}/`)
  vi.resetModules()
  const module = await import('./fetchClient')
  return { ...module, fetchMock }
}

/** The request the client sent in the given call, whatever form it took. */
export function sentRequest(fetchMock: FetchMock, call: number): Request {
  const [input, init] = fetchMock.mock.calls[call] ?? []
  if (input === undefined) throw new Error(`fetch call ${call} was not made`)
  return input instanceof Request ? input : new Request(input, init)
}

/** Replaces the page location so navigation can be observed. */
export function stubLocation(pathname: string) {
  const location = { pathname, href: pathname, replace: vi.fn() }
  vi.stubGlobal('location', location)
  return location
}

export function status(code: number, body?: unknown) {
  return body === undefined
    ? new Response(null, { status: code })
    : Response.json(body, { status: code })
}
