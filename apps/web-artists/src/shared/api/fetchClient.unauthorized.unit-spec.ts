import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  apiOrigin,
  loadFetchClient,
  sentRequest,
  status,
  stubLocation,
} from './fetchClient.fixture'

const selection = vi.hoisted(() => ({ artist: vi.fn<() => string | null>() }))

vi.mock('@shared/auth/accountSelection', () => ({
  selectedRequestArtist: selection.artist,
}))

const credentials = { email: 'a@bitrate.me', password: 'secret-pass' }

beforeEach(() => {
  selection.artist.mockReturnValue('artist-7')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('clientFetchClient on an expired session', () => {
  it('refreshes the session and retries the original request', async () => {
    stubLocation('/dashboard')
    const { clientFetchClient, fetchMock } = await loadFetchClient(
      status(401),
      status(200),
      status(200, { id: 'retried' }),
    )

    const { data } = await clientFetchClient.GET('/api/v1/artists/auth/me')

    expect(data).toEqual({ id: 'retried' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(sentRequest(fetchMock, 1).url).toBe(
      `${apiOrigin}/api/v1/artists/auth/refresh`,
    )
    const retried = sentRequest(fetchMock, 2)
    expect(retried.url).toBe(`${apiOrigin}/api/v1/artists/auth/me`)
    expect(retried.headers.get('X-Artist-Account')).toBe('artist-7')
  })

  it('sends a workspace visitor to login when the refresh fails', async () => {
    const location = stubLocation('/dashboard/releases')
    const { clientFetchClient, fetchMock } = await loadFetchClient(
      status(401),
      status(401),
    )

    const { response } = await clientFetchClient.GET('/api/v1/artists/auth/me')

    expect(response.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(location.href).toBe('/login')
  })

  it('leaves a guest on a public page when the refresh fails', async () => {
    const location = stubLocation('/')
    const { clientFetchClient } = await loadFetchClient(
      status(401),
      status(401),
    )

    const { response } = await clientFetchClient.GET('/api/v1/artists/auth/me')

    expect(response.status).toBe(401)
    expect(location.href).toBe('/')
  })
})

describe('clientFetchClient on a rejected auth request', () => {
  let location: ReturnType<typeof stubLocation>

  beforeEach(() => {
    location = stubLocation('/dashboard')
  })

  it('does not refresh after a failed refresh', async () => {
    const { clientFetchClient, fetchMock } = await loadFetchClient(status(401))

    const { response } = await clientFetchClient.POST(
      '/api/v1/artists/auth/refresh',
    )

    expect(response.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(location.href).toBe('/dashboard')
  })

  it('does not refresh after a failed login', async () => {
    const { clientFetchClient, fetchMock } = await loadFetchClient(status(401))

    const { response } = await clientFetchClient.POST(
      '/api/v1/artists/auth/login',
      { body: credentials },
    )

    expect(response.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(location.href).toBe('/dashboard')
  })

  it('does not refresh after a failed registration', async () => {
    const { clientFetchClient, fetchMock } = await loadFetchClient(status(401))

    const { response } = await clientFetchClient.POST(
      '/api/v1/artists/auth/registration',
      {
        body: {
          ...credentials,
          username: 'stone.ocean',
          acceptLegal: true,
          acceptArtistAgreement: true,
        },
      },
    )

    expect(response.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(location.href).toBe('/dashboard')
  })
})
