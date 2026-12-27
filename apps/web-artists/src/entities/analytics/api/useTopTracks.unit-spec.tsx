import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AnalyticsPeriod } from '../model/analytics.schema'
import { useTopTracks } from './useTopTracks'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

type Props = { artistId: string; days: AnalyticsPeriod; page: number }

const pageOf = (days: number, page: number) => ({
  data: [
    {
      trackId: '019a0000-0000-7000-8000-000000000001',
      title: `Track ${page}`,
      cover: null,
      plays: 5,
      listeners: 1,
    },
  ],
  page,
  limit: 5,
  total: 12,
  days,
  maxPlays: 5,
})

function setup(initial: Props) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(
    ({ artistId, days, page }: Props) => useTopTracks(artistId, days, page),
    { wrapper, initialProps: initial },
  )
}

const first: Props = { artistId: 'artist-1', days: 28, page: 1 }

describe('useTopTracks', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('reads the requested page of the period', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: pageOf(28, 1) })
    const hook = setup(first)
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(pageOf(28, 1))
  })

  it.each([
    ['the response is not ok', { ok: false }, pageOf(28, 1)],
    ['the body does not match', { ok: true }, { ...pageOf(28, 1), limit: 6 }],
    ['the body answers another period', { ok: true }, pageOf(7, 1)],
  ])('fails with the load message when %s', async (_case, response, data) => {
    get.mockResolvedValue({ response, data })
    const hook = setup(first)
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('analytics.error.load')
  })

  it('keeps the previous page on screen while the next page of the same period loads', async () => {
    get.mockResolvedValueOnce({ response: { ok: true }, data: pageOf(28, 1) })
    const hook = setup(first)
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    get.mockReturnValue(new Promise(() => {}))
    hook.rerender({ ...first, page: 2 })
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(hook.result.current.isPlaceholderData).toBe(true)
    expect(hook.result.current.data).toEqual(pageOf(28, 1))
  })

  it.each([
    ['another period', { ...first, days: 7 as const }],
    ['another artist', { ...first, artistId: 'artist-2' }],
  ])('shows no stale page when switching to %s', async (_case, next) => {
    get.mockResolvedValueOnce({ response: { ok: true }, data: pageOf(28, 1) })
    const hook = setup(first)
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    get.mockReturnValue(new Promise(() => {}))
    hook.rerender(next)
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(hook.result.current.isPlaceholderData).toBe(false)
    expect(hook.result.current.data).toBeUndefined()
  })
})
