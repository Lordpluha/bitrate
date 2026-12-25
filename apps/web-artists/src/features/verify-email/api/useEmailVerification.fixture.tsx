import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { vi } from 'vitest'
import { useEmailVerification } from './useEmailVerification'

export const fetchMock = vi.fn<typeof fetch>()

export function respond(status: number, body?: unknown) {
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
    }),
  )
}

export function renderVerification() {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useEmailVerification(), { wrapper }).result.current
}

export function lastRequest() {
  const [url, init] = fetchMock.mock.calls[0] ?? []
  return { url, init }
}
