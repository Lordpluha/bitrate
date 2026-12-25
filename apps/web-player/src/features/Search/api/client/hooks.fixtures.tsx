import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'

export const searchBody = {
  data: {
    tracks: [
      {
        artistId: 'a1',
        id: 't1',
        image: null,
        ownerId: null,
        rank: 0.9,
        subtitle: 'Mira Sol',
        title: 'Night Signal',
        type: 'tracks',
      },
    ],
  },
  limit: 10,
  limitPerType: 10,
  page: 1,
  topResult: null,
  total: 1,
  totals: { tracks: 1 },
}

export const historyBody = {
  data: [
    {
      entityId: null,
      entityType: null,
      id: 'h1',
      query: 'neon',
      searchedAt: '2026-12-20T10:00:00.000Z',
      userId: 'u1',
    },
  ],
  limit: 10,
  page: 1,
  total: 1,
}

export const createClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { gcTime: Number.POSITIVE_INFINITY, retry: false },
    },
  })

export const wrapperFor =
  (client: QueryClient) =>
  ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
