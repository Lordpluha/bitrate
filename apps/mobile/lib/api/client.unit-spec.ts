import type { api as ApiClient } from './client'
import type { sessionEvents as SessionEvents } from './session-events'

/** Expo's native `fetch` resolves with its own class, which is not a global `Response`. */
class NativeResponse {
  readonly headers = new Headers({ 'Content-Type': 'application/json' })

  constructor(
    readonly status: number,
    private readonly body: unknown,
  ) {}

  get ok() {
    return this.status >= 200 && this.status < 300
  }

  text = async () => JSON.stringify(this.body)
  json = async () => this.body
}

describe('api client on a native fetch', () => {
  const fetchMock = jest.fn()
  let api: typeof ApiClient
  let sessionEvents: typeof SessionEvents

  beforeEach(() => {
    jest.resetModules()
    fetchMock.mockReset()
    global.fetch = fetchMock
    api = jest.requireActual<{ api: typeof ApiClient }>('./client').api
    sessionEvents = jest.requireActual<{ sessionEvents: typeof SessionEvents }>('./session-events').sessionEvents
  })

  it('returns the data of a successful response', async () => {
    fetchMock.mockResolvedValue(new NativeResponse(200, { username: 'maya' }))
    const { data } = await api.GET('/api/v1/auth/me')
    expect(data).toEqual({ username: 'maya' })
  })

  it('reports signed out when neither the request nor the refresh is accepted', async () => {
    fetchMock.mockResolvedValue(new NativeResponse(401, { message: 'Unauthorized' }))
    const { response } = await api.GET('/api/v1/auth/me')
    expect(response.status).toBe(401)
  })

  it('replays the request after a refresh', async () => {
    fetchMock
      .mockResolvedValueOnce(new NativeResponse(401, {}))
      .mockResolvedValueOnce(new NativeResponse(200, {}))
      .mockResolvedValueOnce(new NativeResponse(200, { username: 'maya' }))
    const { data } = await api.GET('/api/v1/auth/me')
    expect(data).toEqual({ username: 'maya' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('sends the JSON content type with the session cookies to the configured API origin', async () => {
    fetchMock.mockResolvedValue(new NativeResponse(200, {}))
    // A bodyless GET: openapi-fetch only adds its own Content-Type when there is a body.
    await api.GET('/api/v1/auth/me')
    const request: Request = fetchMock.mock.calls[0][0]
    expect(request.url).toBe('https://api.test/api/v1/auth/me')
    expect(request.headers.get('Content-Type')).toBe('application/json')
    expect(request.credentials).toBe('include')
  })

  it('announces an expired session when the refresh is refused', async () => {
    const listener = jest.fn()
    const unsubscribe = sessionEvents.onExpired(listener)
    fetchMock.mockResolvedValue(new NativeResponse(401, {}))
    await api.GET('/api/v1/auth/me')
    unsubscribe()
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
