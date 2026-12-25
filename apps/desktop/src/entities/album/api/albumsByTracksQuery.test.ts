import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { albumsByTracksQuery } from './albumsByTracksQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

const answer = (data: unknown): FetchResult => ({ data, response: new Response(null) })

const albumA = { id: 'a1', title: 'Night Drive' }

beforeEach(() => {
  api.GET.mockResolvedValue(
    answer({
      data: [
        { trackId: 't1', album: albumA },
        { trackId: 't2', album: null },
      ],
    }),
  )
})

afterEach(() => {
  api.GET.mockReset()
  vi.useRealTimers()
})

/** Lets the observer start its fetch. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

describe('albumsByTracksQuery', () => {
  it('maps each track to its album and leaves out tracks without one', async () => {
    const albums = await newClient().fetchQuery(albumsByTracksQuery(['t1', 't2']))
    expect(albums).toEqual(new Map([['t1', albumA]]))
  })

  it('asks for at most 100 track ids, comma-separated', async () => {
    const ids = Array.from({ length: 101 }, (_, index) => `t${index}`)
    await newClient().fetchQuery(albumsByTracksQuery(ids))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/albums/by-tracks', {
      params: { query: { trackIds: ids.slice(0, 100).join(',') } },
    })
  })

  it('rejects an answer without the data list', async () => {
    api.GET.mockResolvedValue(answer({}))
    await expect(newClient().fetchQuery(albumsByTracksQuery(['t1']))).rejects.toThrow()
  })

  it('shares one cache entry whatever the order of the ids', () => {
    expect(albumsByTracksQuery(['t2', 't1']).queryKey).toEqual(
      albumsByTracksQuery(['t1', 't2']).queryKey,
    )
  })

  it('fetches nothing for an empty track list', async () => {
    const observer = new QueryObserver(newClient(), albumsByTracksQuery([]))
    const unsubscribe = observer.subscribe(() => undefined)
    await settle()
    unsubscribe()
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('fetches as soon as there is a track', async () => {
    const observer = new QueryObserver(newClient(), albumsByTracksQuery(['t1']))
    const unsubscribe = observer.subscribe(() => undefined)
    await settle()
    unsubscribe()
    expect(api.GET).toHaveBeenCalledOnce()
  })

  it('reuses the answer for ten minutes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const client = newClient()
    await client.fetchQuery(albumsByTracksQuery(['t1']))
    vi.setSystemTime(Date.now() + 9 * 60_000)
    await client.fetchQuery(albumsByTracksQuery(['t1']))
    expect(api.GET).toHaveBeenCalledOnce()
    vi.setSystemTime(Date.now() + 2 * 60_000)
    await client.fetchQuery(albumsByTracksQuery(['t1']))
    expect(api.GET).toHaveBeenCalledTimes(2)
  })
})
