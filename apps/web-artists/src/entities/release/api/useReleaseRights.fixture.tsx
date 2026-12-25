import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

export const artistId = 'artist-1'
export const otherArtistId = 'artist-2'
export const releaseId = '019a0000-0000-7000-8000-000000000201'
export const otherReleaseId = '019a0000-0000-7000-8000-000000000202'

/** Listings a confirmed release write must refresh for the artist. */
export const listingScopes = [
  'catalogue',
  'changes',
  'counts',
  'dashboard',
  'delivery',
  'search',
] as const

/** A write hook seen from a caller: the request type does not matter here. */
export interface WriteMutation {
  mutateAsync: (request: never) => Promise<unknown>
}
export type WriteHook = (artistId: string) => WriteMutation
/** The request-level write a hook wraps, as a mock sees it. */
export type Write = (request: never) => Promise<unknown>

/** Renders a hook inside a fresh query client that keeps unobserved data. */
export function renderWithClient<Result>(hook: () => Result) {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(hook, { wrapper }) }
}

/** Seeds cached data under each key so a test can see which ones a write invalidated. */
export function seed(
  client: QueryClient,
  keys: readonly (readonly unknown[])[],
) {
  for (const key of keys) client.setQueryData(key, { seeded: true })
}

export const isInvalidated = (client: QueryClient, key: readonly unknown[]) =>
  client.getQueryState(key)?.isInvalidated === true
