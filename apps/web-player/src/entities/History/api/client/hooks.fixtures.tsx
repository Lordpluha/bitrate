import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'

/** A fetch-client result with this status and body. */
export const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

/** One listening-history entry as the API returns it. */
export const historyEntry = {
  id: 'h1',
  listenedAt: '2026-11-01T00:00:00.000Z',
  track: {
    artistId: 'ar1',
    cover: '/covers/t1.jpg',
    duration: 180,
    id: 't1',
    title: 'Track',
  },
  trackId: 't1',
}

/** A query client that does not retry. */
const createTestClient = () =>
  new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  })

/** Renders a hook inside a fresh query client. */
export const renderWithClient = <TResult,>(hook: () => TResult) => {
  const client = createTestClient()
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(hook, { wrapper }) }
}
