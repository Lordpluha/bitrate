import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'

/** An artist as `GET /artists/{id}` returns it. */
export const artistRow = (id: string) => ({
  avatar: null,
  backgroundImage: null,
  bio: null,
  id,
  monthlyListeners: null,
  username: `user-${id}`,
  verified: false,
})

/** A `GET` result with this status and body. */
export const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

/** A query client that does not retry. */
export const createTestClient = () =>
  new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  })

/** Renders a hook inside the given query client, or a fresh one. */
export const renderWithClient = <TResult,>(
  hook: () => TResult,
  client = createTestClient(),
) => {
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(hook, { wrapper }) }
}
