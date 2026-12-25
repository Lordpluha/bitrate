import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useGenres } from './genres'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const catalogue = [
  { id: '6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f', slug: 'rock', name: 'Rock' },
  { id: '7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d', slug: 'jazz', name: 'Jazz' },
]
const START = new Date('2026-12-01T12:00:00.000Z')
const MINUTE = 60_000

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const mount = () => renderHook(() => useGenres(), { wrapper })
  return { client, mount }
}

describe('useGenres', () => {
  beforeEach(() => {
    get.mockReset()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(START)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('reads the genre catalogue of the artist', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: catalogue })
    const { client, mount } = setup()
    const hook = mount()
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(catalogue)
    expect(client.getQueryData(['genres'])).toEqual(catalogue)
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/genres', {
      signal: expect.any(AbortSignal),
    })
  })

  it('serves a fresh catalogue from cache for ten minutes', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: catalogue })
    const { mount } = setup()
    const first = mount()
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    vi.setSystemTime(START.getTime() + 9 * MINUTE)
    const second = mount()
    expect(second.result.current.data).toEqual(catalogue)
    expect(second.result.current.isStale).toBe(false)
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('reads the catalogue again once it is older than ten minutes', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: catalogue })
    const { mount } = setup()
    const first = mount()
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    vi.setSystemTime(START.getTime() + 11 * MINUTE)
    mount()
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
  })

  it.each([
    ['the response is not ok', { ok: false }, catalogue],
    ['the catalogue is malformed', { ok: true }, [{ id: 'rock' }]],
  ])('fails without retrying when %s', async (_label, response, data) => {
    get.mockResolvedValue({ response, data })
    const { mount } = setup()
    const hook = mount()
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(hook.result.current.error?.message).toBe('media.genres.loadFailed')
    expect(get).toHaveBeenCalledTimes(1)
  })
})
