import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'

/** A fetch-client result with this status and body. */
export const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

/** The account settings as the API returns them. */
export const meSettings = {
  autoplay: true,
  compactLibrary: false,
  explicitContent: true,
  followersVisible: true,
  language: 'en',
  normalizeVolume: false,
  privateSession: false,
  publicPlaylistsOnProfile: true,
  showListeningActivity: true,
  showNowPlaying: true,
  streamingQuality: 'high',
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
