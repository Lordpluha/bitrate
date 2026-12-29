import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ArtistSessionResult } from './artistSession.types'
import { getArtistSession } from './getArtistSession'

type SessionHandler = (() => Promise<ArtistSessionResult>) & {
  serverFnOptions: unknown
}

const server = vi.hoisted(() => ({
  appendResponseHeader: vi.fn(),
  getCookie: vi.fn<(name: string) => string | undefined>(),
  setResponseHeader: vi.fn(),
}))
vi.mock('@tanstack/react-start/server', () => server)
vi.mock('./artistApiUrl', () => ({
  getArtistApiUrl: () => 'https://api.bitrate.test',
}))

/** Turns the builder chain into the bare handler, keeping the options it was created with. */
vi.mock('@tanstack/react-start', () => ({
  createServerFn: (serverFnOptions: unknown) => ({
    handler: (fn: object) => Object.assign(fn, { serverFnOptions }),
  }),
}))

const handler = getArtistSession as unknown as SessionHandler
const fetchMock = vi.fn<typeof fetch>()
const artist = {
  id: 'ce14c750-95c6-4f17-a22a-5a08d0c7f777',
  username: 'Test artist',
  avatar: null,
}
const cookies: Record<string, string> = {
  artist_access_token: 'expired-access',
  artist_refresh_token: 'valid-refresh',
}
const rotated = ['artist_access_token=new-access; Path=/; HttpOnly']

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('getArtistSession', () => {
  it('is a POST server function so rotated cookies are never cached', () => {
    expect(handler.serverFnOptions).toEqual({ method: 'POST' })
  })

  it('marks the response private and uncacheable', async () => {
    await handler()
    expect(server.setResponseHeader).toHaveBeenCalledWith(
      'Cache-Control',
      'private, no-store',
    )
  })

  it('validates the artist cookies against the API and forwards rotated ones', async () => {
    vi.stubGlobal('fetch', fetchMock)
    server.getCookie.mockImplementation((name) => cookies[name])
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(null, { headers: [['set-cookie', rotated[0] ?? '']] }),
      )
      .mockResolvedValueOnce(Response.json(artist))

    expect(await handler()).toEqual({ status: 'authenticated', artist })
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      'https://api.bitrate.test/api/v1/artists/auth/me',
    )
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      headers: { cookie: 'artist_access_token=expired-access' },
    })
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      headers: { cookie: 'artist_refresh_token=valid-refresh' },
    })
    expect(server.appendResponseHeader).toHaveBeenCalledWith(
      'Set-Cookie',
      rotated,
    )
  })
})
