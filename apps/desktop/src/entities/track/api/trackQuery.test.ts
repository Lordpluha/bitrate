import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { trackQuery } from './trackQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const track = { id: 't1', title: 'Neon', cover: null, artistId: 'a1', duration: 200 }

const stubBody = (data: unknown, status = 200) =>
  api.GET.mockResolvedValue({ data, response: new Response(null, { status }) })

const fetchTrack = (id: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(trackQuery(id))

describe('trackQuery', () => {
  it('asks for the track by id', async () => {
    stubBody(track)
    await fetchTrack('t1')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks/{id}', {
      params: { path: { id: 't1' } },
    })
  })

  it('resolves to the validated track', async () => {
    stubBody(track)
    await expect(fetchTrack('t1')).resolves.toEqual(track)
  })

  it('fails with a not-found error when the API answers without a track', async () => {
    stubBody(null)
    const error = await fetchTrack('gone').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404 })
  })

  it('keys the cache by track id', () => {
    expect(trackQuery('t1').queryKey).toEqual(['tracks', 'by-id', 't1'])
  })

  it('keeps a fetched track fresh for ten minutes', () => {
    expect(trackQuery('t1').staleTime).toBe(10 * 60 * 1000)
  })
})
