import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCompilationCatalogue } from './compilation'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

type Props = { page: number; search: string }

const id = '019a0000-0000-7000-8000-000000000200'
const track = {
  id: '019a0000-0000-7000-8000-000000000301',
  title: 'Golden Wind',
  duration: 215,
  isrc: 'USRC17607839',
  cover: null,
}
const pageOf = (page: number, data: unknown[] = [track]) => ({
  data,
  total: 21,
  page,
  limit: 20,
})

function setup(initial: Props) {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(
    ({ page, search }: Props) =>
      useCompilationCatalogue('artist-1', id, page, search),
    { wrapper, initialProps: initial },
  )
  return Object.assign(hook, { client })
}

describe('useCompilationCatalogue', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('reads the requested page of this release catalogue', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: pageOf(1) })
    const hook = setup({ page: 1, search: 'wind' })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(hook.result.current.data).toEqual(pageOf(1))
    expect(get).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/catalogue-tracks',
      {
        params: { path: { id }, query: { page: 1, search: 'wind' } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('caches the page under the artist release key', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: pageOf(1) })
    const hook = setup({ page: 1, search: 'wind' })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    const key = ['releases', 'artist-1', 'compilation-catalogue', id, 1, 'wind']
    expect(hook.client.getQueryData(key)).toEqual(pageOf(1))
  })

  it('leaves out an empty search', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: pageOf(1) })
    const hook = setup({ page: 1, search: '' })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    expect(get.mock.calls[0]?.[1]).toEqual({
      params: { path: { id }, query: { page: 1, search: undefined } },
      signal: expect.any(AbortSignal),
    })
  })

  it.each([
    ['the response is not ok', { ok: false }, pageOf(1)],
    ['a track has no title', { ok: true }, pageOf(1, [{ ...track, title: 1 }])],
    [
      'the page holds more than 20 tracks',
      { ok: true },
      pageOf(
        1,
        Array.from({ length: 21 }, () => track),
      ),
    ],
  ])(
    'fails once with the load message when %s',
    async (_case, response, data) => {
      get.mockResolvedValue({ response, data })
      const hook = setup({ page: 1, search: '' })
      await waitFor(() => expect(hook.result.current.isError).toBe(true))
      expect(hook.result.current.error?.message).toBe('compilation.loadError')
      expect(get).toHaveBeenCalledTimes(1)
    },
  )

  it('keeps the previous page on screen while the next page loads', async () => {
    get.mockResolvedValueOnce({ response: { ok: true }, data: pageOf(1) })
    const hook = setup({ page: 1, search: '' })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    get.mockReturnValue(new Promise(() => {}))
    hook.rerender({ page: 2, search: '' })
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(get.mock.calls[1]?.[1]).toMatchObject({
      params: { query: { page: 2 } },
    })
    expect(hook.result.current.isPlaceholderData).toBe(true)
    expect(hook.result.current.data).toEqual(pageOf(1))
  })

  it('reads again when the search changes', async () => {
    get.mockResolvedValue({ response: { ok: true }, data: pageOf(1) })
    const hook = setup({ page: 1, search: '' })
    await waitFor(() => expect(hook.result.current.isSuccess).toBe(true))
    hook.rerender({ page: 1, search: 'gold' })
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(get.mock.calls[1]?.[1]).toMatchObject({
      params: { query: { search: 'gold' } },
    })
  })
})
