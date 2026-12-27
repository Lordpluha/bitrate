import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArtistAnalytics } from '../model/analytics.schema'
import { useArtistAnalytics } from './useArtistAnalytics'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const overview: ArtistAnalytics = {
  state: 'READY',
  period: {
    from: '2026-10-01T00:00:00.000Z',
    to: '2026-10-28T00:00:00.000Z',
    days: 28,
    timezone: 'UTC',
  },
  freshness: '2026-10-28T00:00:00.000Z',
  totals: { plays: 10, listeners: 2 },
  previous: null,
  daily: [{ date: '2026-10-27', plays: 10 }],
  topTracks: [],
  external: [],
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useArtistAnalytics('artist-1', 28), {
    wrapper,
  })
  return { client, hook }
}

describe('useArtistAnalytics', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('reads the period overview and caches it under the artist', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: overview })
    const { client, hook } = setup()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(overview)
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/analytics', {
      params: { query: { days: 28 } },
      signal: expect.anything(),
    })
    expect(
      client.getQueryData(['releases', 'artist-1', 'analytics', 28]),
    ).toEqual(overview)
  })

  it('fails with the load message when the response is not ok', async () => {
    get.mockResolvedValue({ response: { ok: false }, data: overview })
    const { hook } = setup()
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('analytics.error.load')
  })

  it('fails with the load message when the body does not match', async () => {
    get.mockResolvedValue({
      response: { ok: true },
      data: { ...overview, state: 'UNKNOWN' },
    })
    const { hook } = setup()
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('analytics.error.load')
  })
})
