import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { artistAlbumsQuery } from './artistAlbumsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type AlbumStub = { id: string; title: string; artistId: string; releaseDate: string | null }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const albumOf = (id: string, releaseDate: string | null): AlbumStub => ({
  id,
  title: `Album ${id}`,
  artistId: 'ar1',
  releaseDate,
})

/** Answers page `n` with the n-th of the given albums, one per page. */
const stubPages = (albums: AlbumStub[]) =>
  api.GET.mockImplementation(async (_path, init) => {
    const { page } = (init as { params: { query: { page: number } } }).params.query
    return {
      data: { data: albums.slice(page - 1, page), total: albums.length, page, limit: 100 },
      response: new Response(null),
    }
  })

const fetchAlbums = (artistId: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    artistAlbumsQuery(artistId),
  )

const idsOf = (albums: { id: string }[]) => albums.map(({ id }) => id)

describe('artistAlbumsQuery', () => {
  it('asks for every page of the artist albums with the whole-list page size', async () => {
    stubPages([albumOf('a1', '2020-01-01'), albumOf('a2', '2021-01-01')])
    await fetchAlbums('ar1')
    expect(api.GET).toHaveBeenNthCalledWith(1, '/api/v1/albums', {
      params: { query: { artistId: 'ar1', page: 1, limit: 100 } },
    })
    expect(api.GET).toHaveBeenNthCalledWith(2, '/api/v1/albums', {
      params: { query: { artistId: 'ar1', page: 2, limit: 100 } },
    })
  })

  it('resolves to the validated albums', async () => {
    const album = albumOf('a1', '2020-01-01')
    stubPages([album])
    await expect(fetchAlbums('ar1')).resolves.toEqual([album])
  })

  it('orders the discography newest first', async () => {
    stubPages([
      albumOf('old', '2020-01-01'),
      albumOf('new', '2023-05-01'),
      albumOf('mid', '2021-07-01'),
    ])
    expect(idsOf(await fetchAlbums('ar1'))).toEqual(['new', 'mid', 'old'])
  })

  it('puts releases without a date last', async () => {
    stubPages([
      albumOf('undated', null),
      albumOf('old', '2020-01-01'),
      albumOf('new', '2023-05-01'),
    ])
    expect(idsOf(await fetchAlbums('ar1'))).toEqual(['new', 'old', 'undated'])
  })

  it('keys the cache by artist id', () => {
    expect(artistAlbumsQuery('ar1').queryKey).toEqual(['artists', 'albums', 'ar1'])
  })
})
