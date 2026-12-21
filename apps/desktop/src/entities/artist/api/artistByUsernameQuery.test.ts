import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { artistByUsernameQuery } from './artistByUsernameQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const artist = { id: 'ar1', username: 'nightdrive' }

const stubBody = (data: unknown) =>
  api.GET.mockResolvedValue({ data, response: new Response(null) })

const fetchByUsername = (username: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    artistByUsernameQuery(username),
  )

describe('artistByUsernameQuery', () => {
  it('asks for the artist by username', async () => {
    stubBody(artist)
    await fetchByUsername('nightdrive')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/username/{username}', {
      params: { path: { username: 'nightdrive' } },
    })
  })

  it('resolves to the validated artist', async () => {
    stubBody(artist)
    await expect(fetchByUsername('nightdrive')).resolves.toEqual(artist)
  })

  it('turns a null answer into a not-found error', async () => {
    stubBody(null)
    const error = await fetchByUsername('nobody').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404 })
  })

  it('keys the cache by username and shares the artist stale time', () => {
    const options = artistByUsernameQuery('nightdrive')
    expect(options.queryKey).toEqual(['artists', 'by-username', 'nightdrive'])
    expect(options.staleTime).toBe(600_000)
  })
})
