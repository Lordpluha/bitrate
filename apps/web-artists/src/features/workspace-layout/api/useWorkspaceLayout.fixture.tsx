import { clientFetchClient } from '@shared/api/fetchClient'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { vi } from 'vitest'
import type { StoredTile } from '../model/layout'

export const artistId = 'artist-1'
export const layoutKey = ['releases', artistId, 'layout', 'dashboard'] as const

export const tiles: StoredTile[] = [
  { id: 'current', size: 'M', columns: 8, rows: 4, x: 0, y: 0, hidden: false },
  { id: 'activity', size: 'S', hidden: true },
]

type Method = 'GET' | 'PUT' | 'DELETE'

/** Resolves one client method with the given body in `data`, whatever the status. */
export function respond(method: Method, status: number, data: unknown) {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data,
    error: undefined,
    response: new Response(null, { status }),
  } as never)
}

/** Makes one client method fail before any response arrives. */
export function failNetwork(method: Method) {
  return vi
    .spyOn(clientFetchClient, method)
    .mockRejectedValue(new TypeError('Failed to fetch'))
}

export function renderLayoutHook<Result>(hook: () => Result) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(hook, { wrapper })
  return { result, queryClient }
}
