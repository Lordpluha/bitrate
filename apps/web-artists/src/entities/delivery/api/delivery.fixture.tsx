import type { ApiSchemas } from '@bitrate/contracts'
import { clientFetchClient } from '@shared/api/fetchClient'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { vi } from 'vitest'
import type { ReleaseDelivery } from '../model/delivery.schema'

export const deliveryArtistId = 'artist-1'
export const releaseId = '019a0000-0000-7000-8000-000000000400'
export const otherReleaseId = '019a0000-0000-7000-8000-000000000401'

export const savedDelivery: ReleaseDelivery = {
  releaseId,
  title: 'Golden Wind',
  status: 'READY',
  cover: null,
  updatedAt: '2026-10-05T14:50:31.000Z',
  partner: { connected: true, name: 'Partner' },
  territories: { mode: 'WORLDWIDE', countries: [] },
  destinations: [
    {
      destination: 'SPOTIFY',
      planned: true,
      availability: 'NOT_SENT',
      message: null,
      updatedAt: null,
    },
  ],
  sent: false,
}

export const planInput: ApiSchemas['UpdateDeliveryPlanDto'] = {
  destinations: ['SPOTIFY'],
  territories: { mode: 'WORLDWIDE' },
  expectedUpdatedAt: '2026-10-05T14:50:30.000Z',
}

type Method = 'GET' | 'PUT'

/** Resolves one client method with the given body in `data`, whatever the status. */
export function respondDelivery(method: Method, status: number, data: unknown) {
  return vi.spyOn(clientFetchClient, method).mockResolvedValue({
    data,
    error: undefined,
    response: new Response(null, { status }),
  } as never)
}

/** Makes one client method fail before any response arrives. */
export function failDeliveryNetwork(method: Method) {
  return vi
    .spyOn(clientFetchClient, method)
    .mockRejectedValue(new TypeError('Failed to fetch'))
}

export function renderDeliveryHook<Result>(hook: () => Result) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(hook, { wrapper })
  return { result, queryClient }
}
