import { afterEach, describe, expect, it, vi } from 'vitest'
import { rawRequest } from './rawRequest'
import { onSessionExpired } from './sessionExpiry'

afterEach(() => vi.restoreAllMocks())

/** Answers each call with the next status from the list. */
const stubStatuses = (statuses: number[]) => {
  const queue = [...statuses]
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(null, { status: queue.shift() ?? 500 }))
}

describe('rawRequest', () => {
  it('sends JSON bodies with the session cookies', async () => {
    const fetchSpy = stubStatuses([201])
    await rawRequest({ method: 'POST', path: '/api/v1/playlists', body: { title: 'Mix' } })
    expect(fetchSpy).toHaveBeenCalledWith('/api/v1/playlists', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":"Mix"}',
    })
  })

  it('refreshes and replays once on a 401', async () => {
    stubStatuses([401, 200, 200])
    const response = await rawRequest({ method: 'GET', path: '/api/v1/albums/a1' })
    expect(response.status).toBe(200)
  })

  it('reports the expired session when the refresh fails', async () => {
    stubStatuses([401, 401])
    const expired = vi.fn()
    const unsubscribe = onSessionExpired(expired)
    const response = await rawRequest({ method: 'GET', path: '/api/v1/albums/a1' })
    unsubscribe()
    expect(response.status).toBe(401)
    expect(expired).toHaveBeenCalledOnce()
  })

  it('sends a body-less call without a JSON content type', async () => {
    const fetchSpy = stubStatuses([200])
    await rawRequest({ method: 'DELETE', path: '/api/v1/playlists/p1' })
    expect(fetchSpy).toHaveBeenCalledWith('/api/v1/playlists/p1', {
      method: 'DELETE',
      credentials: 'include',
      headers: undefined,
      body: undefined,
    })
  })

  it('returns a non-401 answer without refreshing the session', async () => {
    const fetchSpy = stubStatuses([404, 200])
    const response = await rawRequest({ method: 'GET', path: '/api/v1/albums/a1' })
    expect(response.status).toBe(404)
    expect(fetchSpy).toHaveBeenCalledOnce()
  })
})
