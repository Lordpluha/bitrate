import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { ARTIST_STALE_TIME, artistQuery } from './artistQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const artist = { id: 'ar1', username: 'nightdrive' }

const stubBody = (data: unknown) =>
  api.GET.mockResolvedValue({ data, response: new Response(null) })

const fetchArtist = (id: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(artistQuery(id))

describe('artistQuery', () => {
  it('asks for the artist by id', async () => {
    stubBody(artist)
    await fetchArtist('ar1')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/{id}', {
      params: { path: { id: 'ar1' } },
    })
  })

  it('resolves to the validated artist', async () => {
    stubBody(artist)
    await expect(fetchArtist('ar1')).resolves.toEqual(artist)
  })

  it('turns a null answer into a not-found error', async () => {
    stubBody(null)
    const error = await fetchArtist('missing').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404 })
  })

  it('keys the cache by artist id', () => {
    expect(artistQuery('ar1').queryKey).toEqual(['artists', 'by-id', 'ar1'])
  })

  it('keeps a profile fresh for ten minutes', () => {
    expect(ARTIST_STALE_TIME).toBe(600_000)
    expect(artistQuery('ar1').staleTime).toBe(600_000)
  })
})
