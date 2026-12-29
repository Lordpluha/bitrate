import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WebPlayerSearchType } from '@/features/Search'
import { useSearchSuggestions } from './useSearchSuggestions'

type Category = { name: string; slug: string; cover: string | null }
type SearchArgs = {
  limit?: number
  query: string
  types?: WebPlayerSearchType[]
}
type SearchData = {
  albums: never[]
  playlists: never[]
  tracks: {
    artistId: string
    artistName: string | null
    cover: string | null
    id: string
    rank: number
    title: string
  }[]
}

const mocks = vi.hoisted(() => ({
  categories: undefined as { data: Category[] } | undefined,
  searchData: undefined as SearchData | undefined,
  useSearch: vi.fn(),
}))

vi.mock('@/features/Search', () => ({
  useSearch: (args: SearchArgs) => {
    mocks.useSearch(args)
    return { data: mocks.searchData }
  },
}))
vi.mock('@/entities/Discovery', () => ({
  useBrowseCategories: () => ({ data: mocks.categories }),
}))
vi.mock('@/shared/i18n', () => ({
  useI18n: () => ({ t: (key: string) => `t:${key}` }),
}))

const results: SearchData = {
  albums: [],
  playlists: [],
  tracks: [
    {
      artistId: 'a1',
      artistName: null,
      cover: null,
      id: 't1',
      rank: 1,
      title: 'Nightcall',
    },
  ],
}

const render = (query: string, debouncedQuery: string) =>
  renderHook(() => useSearchSuggestions({ debouncedQuery, history: [], query }))
    .result.current

describe('useSearchSuggestions', () => {
  beforeEach(() => {
    mocks.categories = undefined
    mocks.searchData = undefined
  })
  afterEach(() => {
    mocks.useSearch.mockReset()
  })

  it('searches the settled query for four tracks, albums and playlists', () => {
    render('night', 'nig')
    expect(mocks.useSearch).toHaveBeenCalledWith({
      limit: 4,
      query: 'nig',
      types: ['tracks', 'albums', 'playlists'],
    })
  })

  it('labels the typed-query suggestion with the translated search label', () => {
    expect(render('night', 'night')).toEqual([
      {
        query: 'night',
        subtitle: 't:common.search',
        title: 'night',
        type: 'query',
      },
    ])
  })

  it('shows search results once the query has settled', () => {
    mocks.searchData = results
    const suggestions = render('night', 'night')
    expect(suggestions.map((s) => s.title)).toEqual(['night', 'Nightcall'])
    expect(suggestions[1]?.subtitle).toBe('t:common.song • t:common.unknown')
  })

  it('hides results that belong to a stale query while typing', () => {
    mocks.searchData = results
    expect(render('nightc', 'night').map((s) => s.title)).toEqual(['nightc'])
  })

  it('suggests matching browse categories with the genre label', () => {
    mocks.categories = {
      data: [{ cover: null, name: 'Night Jazz', slug: 'night-jazz' }],
    }
    const genre = render('night', 'night')[1]
    expect(genre?.title).toBe('Night Jazz')
    expect(genre?.subtitle).toBe('t:search.genre')
  })

  it('works before categories have loaded', () => {
    expect(render('night', 'night')).toHaveLength(1)
  })
})
