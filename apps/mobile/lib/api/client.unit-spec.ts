import type { api as ApiClient } from './client'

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

  beforeEach(() => {
    jest.resetModules()
    fetchMock.mockReset()
    global.fetch = fetchMock
    api = jest.requireActual<{ api: typeof ApiClient }>('./client').api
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
})
