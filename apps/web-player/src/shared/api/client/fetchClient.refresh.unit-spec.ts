import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  API_URL,
  callsTo,
  expiredSession,
  loadFetchClient,
  PLAYER_URL,
  REFRESH_URL,
  respond,
  stubFetch,
  stubWindowAt,
} from './fetchClient.fixtures'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('fetchWithAuthRefresh', () => {
  it('returns any non-401 answer without refreshing', async () => {
    const calls = stubFetch(() => respond(500))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    const response = await fetchWithAuthRefresh(PLAYER_URL)

    expect(response.status).toBe(500)
    expect(calls).toHaveLength(1)
  })

  it('sends the caller init with credentials included by default', async () => {
    const calls = stubFetch(() => respond(200))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    await fetchWithAuthRefresh(PLAYER_URL, { method: 'PUT' })

    expect(calls[0]?.init).toEqual({ method: 'PUT', credentials: 'include' })
  })

  it('keeps credentials the caller chose', async () => {
    const calls = stubFetch(() => respond(200))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    await fetchWithAuthRefresh(PLAYER_URL, { credentials: 'omit' })

    expect(calls[0]?.init?.credentials).toBe('omit')
  })

  it.each([
    ['a URL string', `${API_URL}/api/v1/auth/me`],
    ['a Request', new Request(`${API_URL}/api/v1/auth/me`)],
  ])(
    'never refreshes for an auth endpoint given as %s',
    async (_label, input) => {
      const calls = stubFetch(() => respond(401))
      const { fetchWithAuthRefresh } = await loadFetchClient()

      const response = await fetchWithAuthRefresh(input)

      expect(response.status).toBe(401)
      expect(callsTo(calls, REFRESH_URL)).toHaveLength(0)
    },
  )

  it('refreshes the session and replays the request after a 401', async () => {
    const location = stubWindowAt('/main')
    const calls = stubFetch(expiredSession(200))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    const response = await fetchWithAuthRefresh(PLAYER_URL)

    expect(response.status).toBe(200)
    expect(callsTo(calls, PLAYER_URL)).toHaveLength(2)
    expect(location.href).toBe('https://player.test/main')
  })

  it('posts the refresh to the API without a trailing slash, with cookies', async () => {
    stubWindowAt('/main')
    const calls = stubFetch(expiredSession(200))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    await fetchWithAuthRefresh(PLAYER_URL)

    const [refresh] = callsTo(calls, REFRESH_URL)
    expect(refresh?.init).toEqual({
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
  })

  it('sends a player visitor to login when the refresh is refused', async () => {
    const location = stubWindowAt('/main/library')
    const calls = stubFetch(expiredSession(401))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    const response = await fetchWithAuthRefresh(PLAYER_URL)

    expect(response.status).toBe(401)
    expect(callsTo(calls, PLAYER_URL)).toHaveLength(1)
    expect(location.href).toBe('/auth/login')
  })

  it('treats a refresh that cannot reach the API as refused', async () => {
    const errorLog = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    const location = stubWindowAt('/main')
    const calls = stubFetch((call) => {
      if (call.url === REFRESH_URL) throw new TypeError('Failed to fetch')
      return respond(401)
    })
    const { fetchWithAuthRefresh } = await loadFetchClient()

    const response = await fetchWithAuthRefresh(PLAYER_URL)

    expect(response.status).toBe(401)
    expect(callsTo(calls, PLAYER_URL)).toHaveLength(1)
    expect(location.href).toBe('/auth/login')
    expect(errorLog).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(TypeError),
    )
  })

  it('leaves a visitor on a public page where they are', async () => {
    const location = stubWindowAt('/artist/VLT')
    stubFetch(expiredSession(401))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    await fetchWithAuthRefresh(PLAYER_URL)

    expect(location.href).toBe('https://player.test/artist/VLT')
  })

  it('answers with the 401 when there is no window to redirect', async () => {
    vi.stubGlobal('window', undefined)
    stubFetch(expiredSession(401))
    const { fetchWithAuthRefresh } = await loadFetchClient()

    const response = await fetchWithAuthRefresh(PLAYER_URL)

    expect(response.status).toBe(401)
  })
})
