import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'

type FetchResult = { data?: unknown; response: Response }

const client = vi.hoisted(() => ({
  GET: vi.fn<(path: string) => Promise<FetchResult>>(),
}))
vi.mock('@shared/api/client', () => ({ clientFetchClient: client }))

import { apiQueryKeys } from '@shared/api/queryKeys'
import { usePlayerDevices } from './connectApi'

const renderDevices = (enabled: boolean) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const view = renderHook(() => usePlayerDevices(enabled), { wrapper })
  return { ...view, queryClient }
}

describe('usePlayerDevices', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('loads the account devices under the shared query key', async () => {
    client.GET.mockResolvedValue({
      data: [
        {
          id: 'device-1',
          isActive: true,
          lastSeenAt: '2026-12-01T10:00:00.000Z',
          name: 'Chrome on Linux',
          type: 'desktop',
        },
      ],
      response: new Response(null, { status: 200 }),
    })

    const { queryClient, result } = renderDevices(true)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(client.GET).toHaveBeenCalledWith('/api/v1/me/player/devices')
    expect(result.current.data).toEqual([
      {
        id: 'device-1',
        isActive: true,
        lastSeenAt: new Date('2026-12-01T10:00:00.000Z'),
        name: 'Chrome on Linux',
        type: 'desktop',
      },
    ])
    expect(queryClient.getQueryData(apiQueryKeys.me.playerDevices)).toBe(
      result.current.data,
    )
  })

  it('does not load while disabled', () => {
    const { result } = renderDevices(false)

    expect(result.current.fetchStatus).toBe('idle')
    expect(client.GET).not.toHaveBeenCalled()
  })

  it('surfaces a failed request', async () => {
    client.GET.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 503 }),
    })

    const { result } = renderDevices(true)

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toEqual(
      new ApiRequestError('Failed to load devices', 503),
    )
  })
})
