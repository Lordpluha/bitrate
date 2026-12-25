import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { artistTopTracksQuery } from './artistTopTracksQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const track = { id: 't1', title: 'Neon', artistId: 'ar1' }

const stubTracks = () => api.GET.mockResolvedValue({ data: [track], response: new Response(null) })

const fetchTopTracks = (artistId: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    artistTopTracksQuery(artistId),
  )

describe('artistTopTracksQuery', () => {
  it('asks for the artist ten most played tracks', async () => {
    stubTracks()
    await fetchTopTracks('ar1')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/{id}/top-tracks', {
      params: { path: { id: 'ar1' }, query: { limit: 10 } },
    })
  })

  it('resolves to the validated tracks', async () => {
    stubTracks()
    await expect(fetchTopTracks('ar1')).resolves.toEqual([track])
  })

  it('keys the cache by artist id', () => {
    expect(artistTopTracksQuery('ar1').queryKey).toEqual(['artists', 'top-tracks', 'ar1'])
  })
})
