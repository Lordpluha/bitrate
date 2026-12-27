import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  callsTo,
  expiredSession,
  loadFetchClient,
  PLAYER_URL,
  REFRESH_URL,
  respond,
  stubFetch,
  stubWindowAt,
} from './fetchClient.fixtures'

type ClientModule = Awaited<
  ReturnType<typeof loadFetchClient>
>['clientFetchClient']

const credentials = { email: 'listener@bitrate.test', password: 'secret123' }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('clientFetchClient', () => {
  it('sends JSON requests to the API without a trailing slash', async () => {
    const calls = stubFetch(() => respond(200))
    const { clientFetchClient } = await loadFetchClient()

    await clientFetchClient.GET('/api/v1/me/player')

    const request = calls[0]?.input
    if (!(request instanceof Request)) throw new Error('expected a Request')
    expect(request.url).toBe(PLAYER_URL)
    expect(request.headers.get('Content-Type')).toBe('application/json')
  })

  it('refreshes the session and replays the request after a 401', async () => {
    const location = stubWindowAt('/main')
    const calls = stubFetch(expiredSession(200))
    const { clientFetchClient } = await loadFetchClient()

    const { response } = await clientFetchClient.GET('/api/v1/me/player')

    expect(response.status).toBe(200)
    expect(callsTo(calls, REFRESH_URL)).toHaveLength(1)
    expect(callsTo(calls, PLAYER_URL)).toHaveLength(2)
    expect(location.href).toBe('https://player.test/main')
  })

  it('passes any other failure through without refreshing', async () => {
    const calls = stubFetch(() => respond(500))
    const { clientFetchClient } = await loadFetchClient()

    const { response } = await clientFetchClient.GET('/api/v1/me/player')

    expect(response.status).toBe(500)
    expect(callsTo(calls, REFRESH_URL)).toHaveLength(0)
  })

  it('sends a player visitor to login when the refresh is refused', async () => {
    const location = stubWindowAt('/main')
    const calls = stubFetch(expiredSession(401))
    const { clientFetchClient } = await loadFetchClient()

    const { response } = await clientFetchClient.GET('/api/v1/me/player')

    expect(response.status).toBe(401)
    expect(callsTo(calls, PLAYER_URL)).toHaveLength(1)
    expect(location.href).toBe('/auth/login')
  })
})

describe('clientFetchClient on auth endpoints', () => {
  it.each([
    [
      'login',
      (client: ClientModule) =>
        client.POST('/api/v1/auth/login', { body: credentials }),
    ],
    [
      'registration',
      (client: ClientModule) =>
        client.POST('/api/v1/auth/registration', {
          body: { ...credentials, username: 'listener', acceptLegal: true },
        }),
    ],
    ['refresh', (client: ClientModule) => client.POST('/api/v1/auth/refresh')],
  ])('answers a 401 from %s without refreshing', async (_label, send) => {
    const location = stubWindowAt('/main')
    const calls = stubFetch(() => respond(401))
    const { clientFetchClient } = await loadFetchClient()

    const { response } = await send(clientFetchClient)

    expect(response.status).toBe(401)
    expect(calls).toHaveLength(1)
    expect(location.href).toBe('https://player.test/main')
  })
})
