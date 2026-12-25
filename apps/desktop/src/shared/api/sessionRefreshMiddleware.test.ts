import { afterEach, describe, expect, it, vi } from 'vitest'
import { onSessionExpired } from './sessionExpiry'
import { sessionRefreshMiddleware } from './sessionRefreshMiddleware'

const ORIGIN = 'http://127.0.0.1:47810'

type Hooks = Required<Pick<typeof sessionRefreshMiddleware, 'onRequest' | 'onResponse'>>
const hooks = sessionRefreshMiddleware as Hooks

/** Runs a request through the middleware with the given first answer. */
const run = async (path: string, status: number) => {
  const request = new Request(`${ORIGIN}${path}`)
  const context = { request, id: '1', schemaPath: path, params: {}, options: {} } as never
  await hooks.onRequest(context)
  const response = new Response(null, { status })
  return hooks.onResponse({ ...(context as object), request, response } as never)
}

const stubFetch = (answers: Record<string, number>) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const path = url.startsWith('http') ? new URL(url).pathname : url
    return new Response(null, { status: answers[path] ?? 500 })
  })

afterEach(() => vi.restoreAllMocks())

describe('sessionRefreshMiddleware', () => {
  it('passes non-401 answers through untouched', async () => {
    const fetchSpy = stubFetch({})
    const response = await run('/api/v1/tracks', 200)
    expect(response?.status).toBe(200)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refreshes once and replays the request on a 401', async () => {
    const fetchSpy = stubFetch({ '/api/v1/auth/refresh': 200, '/api/v1/tracks': 200 })
    const response = await run('/api/v1/tracks', 401)
    expect(response?.status).toBe(200)
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('shares one refresh between concurrent 401s', async () => {
    const fetchSpy = stubFetch({ '/api/v1/auth/refresh': 200, '/api/v1/tracks': 200 })
    await Promise.all([run('/api/v1/tracks', 401), run('/api/v1/tracks', 401)])
    const refreshCalls = fetchSpy.mock.calls.filter(([input]) => input === '/api/v1/auth/refresh')
    expect(refreshCalls).toHaveLength(1)
  })

  it('reports an expired session when the refresh fails', async () => {
    stubFetch({ '/api/v1/auth/refresh': 401 })
    const expired = vi.fn()
    const unsubscribe = onSessionExpired(expired)
    const response = await run('/api/v1/auth/me', 401)
    unsubscribe()
    expect(response?.status).toBe(401)
    expect(expired).toHaveBeenCalledOnce()
  })

  it('replays a request at most once', async () => {
    const fetchSpy = stubFetch({ '/api/v1/auth/refresh': 200, '/api/v1/tracks': 200 })
    const request = new Request(`${ORIGIN}/api/v1/tracks`)
    const context = { request, id: '1', schemaPath: '/api/v1/tracks', params: {}, options: {} }
    await hooks.onRequest(context as never)
    const answer = () => ({ ...context, response: new Response(null, { status: 401 }) }) as never
    await hooks.onResponse(answer())
    fetchSpy.mockClear()
    const second = await hooks.onResponse(answer())
    expect(second?.status).toBe(401)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('never refreshes on the auth endpoints themselves', async () => {
    const fetchSpy = stubFetch({})
    const response = await run('/api/v1/auth/login', 401)
    expect(response?.status).toBe(401)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
