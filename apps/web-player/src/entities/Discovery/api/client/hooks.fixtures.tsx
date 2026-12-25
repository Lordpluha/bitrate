import {
  QueryClient,
  QueryClientProvider,
  type UseQueryResult,
} from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import {
  pageOf,
  person,
  playlistRow,
  trackRow,
} from './discovery.schemas.fixtures'
import {
  useArtistCharts,
  useArtistPlaylists,
  useBrowseCategories,
  useCategoryPlaylists,
  useCharts,
  useRecommendationsFeed,
  useTopArtists,
  useTopTracks,
} from './hooks'

/** A `GET` result the API accepted. */
export const okResponse = (data: unknown) => ({
  data,
  response: new Response(null, { status: 200 }),
})

/** A `GET` result the API refused. */
export const failedResponse = (status: number) => ({
  data: undefined,
  response: new Response(null, { status }),
})

/** Valid payloads, one per discovery endpoint. */
export const payloads = {
  artistCharts: pageOf([
    { avatar: null, bio: null, id: 'u1', listeners: 9, username: 'neo' },
  ]),
  categories: pageOf([
    {
      _count: { albums: 1, artists: 2, tracks: 3 },
      color: null,
      cover: null,
      description: null,
      id: 'c1',
      name: 'Rock',
      slug: 'rock',
    },
  ]),
  feed: { sections: [{ id: 's1', items: [trackRow], title: 'For you' }] },
  playlists: pageOf([playlistRow]),
  topArtists: pageOf([{ ...person, bio: null, plays: 4 }]),
  topTracks: pageOf([{ ...trackRow, plays: 5 }]),
  tracks: pageOf([trackRow]),
}

/** Renders a hook inside a fresh query client that does not retry. */
export const renderWithClient = <TResult,>(hook: () => TResult) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(hook, { wrapper }) }
}

/** One discovery query hook, the request it must send and how long it stays fresh. */
export type DiscoveryHookCase = {
  name: string
  render: () => UseQueryResult<unknown>
  path: string
  init?: object
  payload: unknown
  freshMinutes: number
}

const minute = 60_000

export const discoveryHookCases: DiscoveryHookCase[] = [
  {
    freshMinutes: 10,
    init: { params: { query: { limit: 30, page: 2 } } },
    name: 'useBrowseCategories',
    path: '/api/v1/browse/categories',
    payload: payloads.categories,
    render: () => useBrowseCategories(2, 30),
  },
  {
    freshMinutes: 5,
    init: { params: { path: { slug: 'rock' }, query: { limit: 10, page: 3 } } },
    name: 'useCategoryPlaylists',
    path: '/api/v1/browse/categories/{slug}/playlists',
    payload: payloads.playlists,
    render: () => useCategoryPlaylists('rock', 3, 10),
  },
  {
    freshMinutes: 1,
    name: 'useRecommendationsFeed',
    path: '/api/v1/recommendations/feed',
    payload: payloads.feed,
    render: () => useRecommendationsFeed(),
  },
  {
    freshMinutes: 5,
    init: { params: { path: { id: 'u1' }, query: { limit: 6, page: 2 } } },
    name: 'useArtistPlaylists',
    path: '/api/v1/artists/{id}/playlists',
    payload: payloads.playlists,
    render: () => useArtistPlaylists('u1', 2, 6),
  },
  {
    freshMinutes: 5,
    init: {
      params: {
        query: {
          country: 'UA',
          genre: 'rock',
          limit: 5,
          page: 2,
          scope: 'country',
        },
      },
    },
    name: 'useCharts',
    path: '/api/v1/charts/tracks',
    payload: payloads.tracks,
    render: () =>
      useCharts({
        country: 'UA',
        genre: 'rock',
        limit: 5,
        page: 2,
        scope: 'country',
      }),
  },
  {
    freshMinutes: 5,
    init: { params: { query: { limit: 7, page: 4, scope: 'viral' } } },
    name: 'useArtistCharts',
    path: '/api/v1/charts/artists',
    payload: payloads.artistCharts,
    render: () => useArtistCharts({ limit: 7, page: 4, scope: 'viral' }),
  },
  {
    freshMinutes: 5,
    init: { params: { query: { limit: 8, page: 2, range: 'short' } } },
    name: 'useTopTracks',
    path: '/api/v1/me/top/tracks',
    payload: payloads.topTracks,
    render: () => useTopTracks('short', 2, 8),
  },
  {
    freshMinutes: 5,
    init: { params: { query: { limit: 9, page: 3, range: 'long' } } },
    name: 'useTopArtists',
    path: '/api/v1/me/top/artists',
    payload: payloads.topArtists,
    render: () => useTopArtists('long', 3, 9),
  },
]

/** Just under the freshness window, in milliseconds. */
export const almostStaleMs = (testCase: DiscoveryHookCase) =>
  testCase.freshMinutes * minute - minute / 2
