import type { ApiSchemas } from '@bitrate/contracts'

import { api } from '@/lib/api/client'
import { ensureOk } from '@/lib/api/ensure-ok'

import type { SearchFilter } from './search-filter'

export type SearchResponse = ApiSchemas['SearchResponseEntity']

type FetchSearchInput = { query: string; filter: SearchFilter; signal: AbortSignal }

const RESULTS_PER_TYPE = 20

/**
 * `GET /search`. The contract promises all four result lists, but with `types` set the API sends
 * only the requested ones, so the missing lists are filled in here.
 */
export async function fetchSearch({ query, filter, signal }: FetchSearchInput): Promise<SearchResponse> {
  const { data, response } = await api.GET('/api/v1/search', {
    params: { query: { q: query, limit: RESULTS_PER_TYPE, ...(filter === 'all' ? {} : { types: [filter] }) } },
    signal,
  })
  ensureOk(response, 'Search failed')
  if (!data) throw new Error('Search returned no body')

  const lists: Partial<SearchResponse['data']> = data.data
  return { ...data, data: { tracks: [], artists: [], albums: [], playlists: [], ...lists } }
}
