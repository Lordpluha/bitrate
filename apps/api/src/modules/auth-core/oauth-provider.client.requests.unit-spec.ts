import type { AppConfig } from '@common/config'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { ConfigService } from '@nestjs/config'
import { OAuthProviderClient } from './oauth-provider.client'

/** What the providers see of each request: the requests the client sends them. */
const CONFIG: Partial<Record<keyof AppConfig, string>> = {
  API_BASE_URL: 'https://api.example.com',
  OAUTH_GOOGLE_CLIENT_ID: 'google-id',
  OAUTH_GOOGLE_CLIENT_SECRET: 'google-secret',
  OAUTH_FACEBOOK_APP_ID: 'fb-id',
  OAUTH_FACEBOOK_APP_SECRET: 'fb-secret',
}

const config = {
  get: (key: keyof AppConfig) => CONFIG[key],
} as unknown as ConfigService<AppConfig>

const jsonResponse = (body: unknown) => ({ json: async () => body }) as Response

describe('OAuthProviderClient requests', () => {
  const realFetch = global.fetch
  let client: OAuthProviderClient
  let fetchMock: jest.Mock<typeof fetch>

  /** The arguments of the client's nth request. */
  const requestAt = (index: number) => {
    const call = fetchMock.mock.calls[index]
    if (!call) throw new Error(`The client sent no request #${index}`)
    return call
  }

  beforeEach(() => {
    client = new OAuthProviderClient(config)
    fetchMock = jest.fn<typeof fetch>()
    global.fetch = fetchMock
  })

  afterEach(() => {
    global.fetch = realFetch
  })

  it('generates a fresh 32-byte hex state on every call', () => {
    const first = client.generateState()

    expect(first).toMatch(/^[0-9a-f]{64}$/)
    expect(client.generateState()).not.toBe(first)
  })

  it('posts the Google code exchange as a form with the app credentials', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: 'g-token' }))
      .mockResolvedValueOnce(
        jsonResponse({ id: 'g-1', email: 'a@example.com', name: 'A', verified_email: true }),
      )

    await client.exchange('google', 'the-code', 'auth/oauth')

    const [url, init] = requestAt(0)
    expect(url).toBe('https://oauth2.googleapis.com/token')
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' })
    const body = init?.body as URLSearchParams
    expect(Object.fromEntries(body.entries())).toEqual({
      code: 'the-code',
      client_id: 'google-id',
      client_secret: 'google-secret',
      redirect_uri: 'https://api.example.com/api/v1/auth/oauth/google/callback',
      grant_type: 'authorization_code',
    })
  })

  it('reads the Google profile with the exchanged token as a bearer credential', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: 'g-token' }))
      .mockResolvedValueOnce(
        jsonResponse({ id: 'g-1', email: 'a@example.com', name: 'A', verified_email: true }),
      )

    await client.exchange('google', 'the-code', 'auth/oauth')

    const [url, init] = requestAt(1)
    expect(url).toBe('https://www.googleapis.com/oauth2/v2/userinfo')
    expect(init?.headers).toEqual({ Authorization: 'Bearer g-token' })
  })

  it('exchanges a Facebook code with the app credentials and returns the profile', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: 'fb-token' }))
      .mockResolvedValueOnce(jsonResponse({ id: 'f-1', email: 'f@example.com', name: 'F' }))

    await expect(client.exchange('facebook', 'the-code', 'artists/auth/oauth')).resolves.toEqual({
      id: 'f-1',
      email: 'f@example.com',
      name: 'F',
    })

    const tokenUrl = new URL(String(requestAt(0)[0]))
    expect(`${tokenUrl.origin}${tokenUrl.pathname}`).toBe(
      'https://graph.facebook.com/v19.0/oauth/access_token',
    )
    expect(Object.fromEntries(tokenUrl.searchParams.entries())).toEqual({
      client_id: 'fb-id',
      client_secret: 'fb-secret',
      redirect_uri: 'https://api.example.com/api/v1/artists/auth/oauth/facebook/callback',
      code: 'the-code',
    })
    expect(new URL(String(requestAt(1)[0])).searchParams.get('access_token')).toBe('fb-token')
  })
})
