import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type AlbumsInit = { params: { query: { trackIds: string } } }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: AlbumsInit) => Promise<unknown>>(),
}))

vi.mock('@/shared/api/client/fetchClient', () => ({ clientFetchClient: api }))

import { useTrackAlbums } from './trackAlbums'

const album = { id: 'al1', title: 'First Light' }

const okAlbums = (init: AlbumsInit) => ({
  data: {
    data: init.params.query.trackIds.split(',').map((trackId) => ({
      album: trackId === 't-single' ? null : album,
      trackId,
    })),
  },
  response: { ok: true, status: 200 },
})

const renderAlbums = (trackIds: string[]) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useTrackAlbums(trackIds), { wrapper })
}

describe('useTrackAlbums', () => {
  beforeEach(() => {
    api.GET.mockImplementation((_path, init) => Promise.resolve(okAlbums(init)))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('maps each track to its album, and a single to null', async () => {
    const { result } = renderAlbums(['t1', 't-single'])

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/albums/by-tracks', {
      params: { query: { trackIds: 't1,t-single' } },
    })
    expect(result.current.data?.get('t1')).toEqual(album)
    expect(result.current.data?.get('t-single')).toBeNull()
    expect(result.current.data?.size).toBe(2)
  })

  it('asks for a long list in batches the API accepts', async () => {
    const ids = Array.from({ length: 150 }, (_, index) => `t${index}`)
    const { result } = renderAlbums(ids)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const sent = api.GET.mock.calls.map(
      ([, init]) => init.params.query.trackIds,
    )
    expect(sent).toEqual([
      ids.slice(0, 100).join(','),
      ids.slice(100).join(','),
    ])
    expect(result.current.data?.get('t149')).toEqual(album)
  })

  it('fails when the API refuses the request, whatever the body', async () => {
    api.GET.mockResolvedValue({
      data: { data: [{ album, trackId: 't1' }] },
      response: { ok: false, status: 500 },
    })
    const { result } = renderAlbums(['t1'])

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe(
      'Failed to load the tracks’ albums',
    )
  })

  it('fails on a payload of an unexpected shape', async () => {
    api.GET.mockResolvedValue({
      data: { data: [{ album: { id: 'al1' }, trackId: 't1' }] },
      response: { ok: true, status: 200 },
    })
    const { result } = renderAlbums(['t1'])

    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('asks nothing for an empty list', async () => {
    const { result } = renderAlbums([])

    await act(async () => {
      await Promise.resolve()
    })

    expect(api.GET).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
    expect(result.current.fetchStatus).toBe('idle')
  })

  it('keeps the albums fresh for a few minutes', async () => {
    const { rerender, result } = renderAlbums(['t1'])
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const later = Date.now() + 60_000
    vi.spyOn(Date, 'now').mockReturnValue(later)
    rerender()

    expect(result.current.isStale).toBe(false)
  })
})
