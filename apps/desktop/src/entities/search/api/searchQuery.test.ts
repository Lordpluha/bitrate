import { QueryClient, keepPreviousData } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { searchQuery } from './searchQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const hit = { id: 't1', title: 'Neon', subtitle: 'Arc', image: null, type: 'track' }

const results = {
  data: { tracks: [hit], artists: [], albums: [], playlists: [] },
  totals: { tracks: 1, artists: 0, albums: 0, playlists: 0 },
  topResult: hit,
}

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

describe('searchQuery', () => {
  it('keys the search by query, kind and limit, defaulting to all kinds and six per kind', () => {
    expect(searchQuery({ query: 'neon' }).queryKey).toEqual(['search', 'neon', 'all', 6])
    expect(searchQuery({ query: 'neon', type: 'albums', limit: 30 }).queryKey).toEqual([
      'search',
      'neon',
      'albums',
      30,
    ])
  })

  it('searches only once the query has a non-blank character', () => {
    expect(searchQuery({ query: '' }).enabled).toBe(false)
    expect(searchQuery({ query: '   ' }).enabled).toBe(false)
    expect(searchQuery({ query: 'n' }).enabled).toBe(true)
    expect(searchQuery({ query: ' neon ' }).enabled).toBe(true)
  })

  it('keeps the previous results while the next arrive', () => {
    expect(searchQuery({ query: 'neon' }).placeholderData).toBe(keepPreviousData)
  })

  it('asks for the first page of every kind when no kind is given', async () => {
    api.GET.mockResolvedValue(answer(results))
    await client().fetchQuery(searchQuery({ query: 'neon' }))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/search', {
      params: { query: { q: 'neon', types: undefined, limit: 6, page: 1 } },
    })
  })

  it('narrows the request to the chosen kind and limit', async () => {
    api.GET.mockResolvedValue(answer(results))
    await client().fetchQuery(searchQuery({ query: 'neon', type: 'tracks', limit: 20 }))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/search', {
      params: { query: { q: 'neon', types: ['tracks'], limit: 20, page: 1 } },
    })
  })

  it('returns the validated results', async () => {
    api.GET.mockResolvedValue(answer(results))
    await expect(client().fetchQuery(searchQuery({ query: 'neon' }))).resolves.toEqual(results)
  })

  it('rejects an answer without the per-kind totals', async () => {
    api.GET.mockResolvedValue(answer({ data: results.data }))
    await expect(client().fetchQuery(searchQuery({ query: 'neon' }))).rejects.toThrow()
  })

  it('fails when the API refuses', async () => {
    api.GET.mockResolvedValue(answer(undefined, 500))
    await expect(client().fetchQuery(searchQuery({ query: 'neon' }))).rejects.toMatchObject({
      status: 500,
    })
  })
})
