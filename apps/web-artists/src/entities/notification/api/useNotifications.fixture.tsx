import { clientFetchClient } from '@shared/api/fetchClient'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { vi } from 'vitest'

export const artistId = 'artist-1'
export const notificationsKey = ['releases', artistId, 'notifications'] as const
export const preferencesKey = [...notificationsKey, 'preferences'] as const
export const otherArtistKey = ['releases', 'artist-2', 'notifications'] as const

export const notificationList = {
  data: [
    {
      id: 'n-1',
      kind: 'RELEASE_APPROVED' as const,
      actionRequired: false,
      releaseId: '019a0000-0000-7000-8000-000000000400',
      releaseTitle: 'Golden Wind',
      at: '2026-12-01T10:00:00.000Z',
      unread: true,
    },
  ],
  unread: 1,
  seenAt: null,
}

export const preferences = { mutedInApp: ['REVIEW' as const] }

type Method = 'GET' | 'POST' | 'PUT'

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

export function renderNotificationHook<Result>(hook: () => Result) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(hook, { wrapper })
  return { result, queryClient }
}
