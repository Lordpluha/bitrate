import { clientFetchClient } from '@shared/api/fetchClient'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { vi } from 'vitest'
import { useAuth } from './useAuth'
import type { TestArtist } from './useAuth.router.fixture'

export { resetRouter, router } from './useAuth.router.fixture'

export const authKey = ['auth', 'artist'] as const
export const fetchedArtist: TestArtist = { id: 'artist-1', name: 'Fetched' }
export const dashboardArtist: TestArtist = { id: 'artist-2', name: 'Guarded' }

type Method = 'GET' | 'POST'

export function respond(method: Method, data: unknown, error?: unknown) {
  return vi
    .spyOn(clientFetchClient, method)
    .mockResolvedValue({ data, error, response: new Response(null) } as never)
}

export function renderAuth(queryClient = new QueryClient()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const rendered = renderHook(() => useAuth(), { wrapper })
  return { ...rendered, queryClient }
}
