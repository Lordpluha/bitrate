import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArtistDashboard } from '../model/dashboard.schema'
import { useArtistDashboard } from './useArtistDashboard'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const dashboard: ArtistDashboard = {
  counts: { releases: 2, drafts: 1, inReview: 0, released: 1, tracks: 3 },
  currentRelease: null,
  attention: [],
  upcoming: [],
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useArtistDashboard('artist-1'), { wrapper })
  return { client, hook }
}

describe('useArtistDashboard', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('reads the dashboard and caches it under the artist music scope', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: dashboard })
    const { client, hook } = setup()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(dashboard)
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/dashboard', {
      signal: expect.any(AbortSignal),
    })
    expect(client.getQueryData(['releases', 'artist-1', 'dashboard'])).toEqual(
      dashboard,
    )
  })

  it('is refreshed by invalidating the artist music scope', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: dashboard })
    const { client, hook } = setup()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    await client.invalidateQueries({ queryKey: ['releases', 'artist-1'] })
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
  })

  it('keeps the dashboard fresh for ten seconds', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: dashboard })
    const { hook } = setup()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.isStale).toBe(false)
  })

  it('fails with the load message when the response is not ok', async () => {
    get.mockResolvedValue({ response: { ok: false }, data: dashboard })
    const { hook } = setup()
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('dashboard.error.load')
  })

  it('fails with the load message when the body does not match', async () => {
    get.mockResolvedValue({
      response: { ok: true },
      data: { ...dashboard, counts: { releases: -1 } },
    })
    const { hook } = setup()
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('dashboard.error.load')
  })
})
