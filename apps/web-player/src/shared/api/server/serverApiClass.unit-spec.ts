import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type ClientOptions = Record<string, unknown>
type RequestHook = (input: { request: Request }) => Promise<Request>
type Middleware = { onRequest?: RequestHook }

const { createClient, cookieJar, middlewares } = vi.hoisted(() => {
  const middlewares: Middleware[] = []
  return {
    cookieJar: { value: '' },
    middlewares,
    createClient: vi.fn((_options: ClientOptions) => ({
      use: (middleware: Middleware) => {
        middlewares.push(middleware)
      },
    })),
  }
})

vi.mock('server-only', () => ({}))
vi.mock('openapi-fetch', () => ({ default: createClient }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ toString: () => cookieJar.value }),
}))

const sendThroughMiddleware = async () => {
  const onRequest = middlewares[0]?.onRequest
  if (!onRequest) throw new Error('No request middleware registered')
  return onRequest({ request: new Request('http://api.internal/v1/me') })
}

describe('ServerApi client', () => {
  beforeEach(async () => {
    vi.stubEnv('API_URL', 'http://api.internal:3000')
    await import('./serverApiClass')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
    createClient.mockClear()
    middlewares.length = 0
    cookieJar.value = ''
  })

  it('sends JSON with credentials to the configured API origin', () => {
    expect(createClient).toHaveBeenCalledWith({
      baseUrl: 'http://api.internal:3000',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
  })

  it("forwards the visitor's cookies to the API", async () => {
    cookieJar.value = 'access_token=abc; theme=dark'

    const request = await sendThroughMiddleware()

    expect(request.headers.get('Cookie')).toBe('access_token=abc; theme=dark')
  })

  it('sends no cookie header for a visitor without cookies', async () => {
    const request = await sendThroughMiddleware()

    expect(request.headers.has('Cookie')).toBe(false)
  })
})
