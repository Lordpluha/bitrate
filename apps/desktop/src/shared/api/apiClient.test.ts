import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'

const ORIGIN = 'http://127.0.0.1:47810'

afterEach(() => vi.restoreAllMocks())

/** A per-call transport that records the request the client built and answers with `status`. */
const transport = (status: number) => {
  const seen: Request[] = []
  const fetch = async (request: Request) => {
    seen.push(request)
    return Response.json({ id: 'u1' }, { status })
  }
  return { fetch, seen }
}

describe('apiClient', () => {
  it('sends the session cookies with every call', async () => {
    const { fetch, seen } = transport(200)
    await apiClient.GET('/api/v1/auth/me', { baseUrl: ORIGIN, fetch })
    expect(seen).toHaveLength(1)
    expect(seen[0]?.credentials).toBe('include')
    expect(seen[0]?.url).toBe(`${ORIGIN}/api/v1/auth/me`)
  })

  it('renews the session and replays the call on a 401', async () => {
    const { fetch } = transport(401)
    const globalFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => Response.json({ id: 'u1' }, { status: 200 }))
    const result = await apiClient.GET('/api/v1/auth/me', { baseUrl: ORIGIN, fetch })
    expect(result.response.status).toBe(200)
    expect(globalFetch).toHaveBeenCalledWith('/api/v1/auth/refresh', expect.anything())
  })
})
