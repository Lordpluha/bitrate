import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'

/** A playlist row every playlist response schema accepts. */
export const playlistRow = (id: string) => ({
  _count: { tracks: 0 },
  cover: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: null,
  id,
  isPublic: true,
  title: `Playlist ${id}`,
  tracks: [],
  updatedAt: '2026-11-01T00:00:00.000Z',
  userId: 'u1',
})

export const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

/** Retries once without delay unless a hook turns retries off. */
export const createWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: 1, retryDelay: 0 } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}
