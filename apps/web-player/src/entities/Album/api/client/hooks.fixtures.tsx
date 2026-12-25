import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'

/** An album row as `GET /albums` returns it. */
export const albumRow = (id: string) => ({
  artistId: 'ar1',
  cover: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: null,
  id,
  releaseDate: null,
  title: `Album ${id}`,
  updatedAt: '2026-11-01T00:00:00.000Z',
})

type AlbumPageInput = { ids: string[]; page: number; total: number }

/** A `GET` result carrying one page of 100 albums. */
export const albumPage = ({ ids, page, total }: AlbumPageInput) => ({
  data: { data: ids.map(albumRow), limit: 100, page, total },
  response: new Response(null, { status: 200 }),
})

/** A `GET` result the API refused. */
export const failedResponse = (status: number) => ({
  data: undefined,
  response: new Response(null, { status }),
})

/** Renders a hook inside a fresh query client that does not retry. */
export const renderWithClient = <TResult,>(hook: () => TResult) => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(hook, { wrapper }) }
}
