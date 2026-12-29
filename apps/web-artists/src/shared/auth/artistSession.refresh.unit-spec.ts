import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveArtistSession } from './artistSession'

const artist = {
  id: 'ce14c750-95c6-4f17-a22a-5a08d0c7f777',
  username: 'Test artist',
  avatar: null,
}
const config = {
  apiUrl: 'http://localhost:3000',
  accessCookieName: 'artist_access_token',
  refreshCookieName: 'artist_refresh_token',
  refreshToken: 'valid-refresh',
}
const rotatedAccess = 'artist_access_token=new-access; Path=/; HttpOnly'
const rotatedRefresh = 'artist_refresh_token=new-refresh; Path=/; HttpOnly'
const fetchMock = vi.fn<typeof fetch>()

function refreshResponse(status: number, cookies: string[]): Response {
  return new Response(null, {
    status,
    headers: cookies.map((cookie): [string, string] => ['set-cookie', cookie]),
  })
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('artist session refresh', () => {
  it('ignores an identity body sent with a failed status', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(artist, { status: 500 }))
    expect(
      await resolveArtistSession({ ...config, accessToken: 'valid' }),
    ).toEqual({ status: 'unavailable' })
  })

  it('treats a refresh the API forbids as signed out', async () => {
    fetchMock.mockResolvedValueOnce(refreshResponse(403, []))
    expect(await resolveArtistSession(config)).toEqual({
      status: 'unauthenticated',
    })
  })

  it('reports a failed refresh as unavailable without using its cookies', async () => {
    fetchMock
      .mockResolvedValueOnce(refreshResponse(500, [rotatedAccess]))
      .mockResolvedValueOnce(Response.json(artist))
    const onCookies = vi.fn()
    expect(await resolveArtistSession(config, onCookies)).toEqual({
      status: 'unavailable',
    })
    expect(onCookies).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports a refresh without a new access cookie as unavailable', async () => {
    fetchMock
      .mockResolvedValueOnce(refreshResponse(200, [rotatedRefresh]))
      .mockResolvedValueOnce(Response.json(artist))
    const onCookies = vi.fn()
    expect(await resolveArtistSession(config, onCookies)).toEqual({
      status: 'unavailable',
    })
    expect(onCookies).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('refreshes without a cookie forwarder', async () => {
    fetchMock
      .mockResolvedValueOnce(refreshResponse(200, [rotatedAccess]))
      .mockResolvedValueOnce(Response.json(artist))
    expect(await resolveArtistSession(config)).toEqual({
      status: 'authenticated',
      artist,
    })
  })
})
