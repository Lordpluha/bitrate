import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTrackLike } from './useTrackLike'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type ApiCall = (path: string, init: unknown) => Promise<FetchResult>
type LikeState = ReturnType<typeof useTrackLike>

const api = vi.hoisted(() => ({
  GET: vi.fn<ApiCall>(),
  POST: vi.fn<ApiCall>(),
  DELETE: vi.fn<ApiCall>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ok: FetchResult = { response: new Response(null, { status: 204 }) }
const failed: FetchResult = { response: new Response(null, { status: 500 }) }

/** The listener has liked the given tracks. */
const stubLiked = (ids: string[]) =>
  api.GET.mockImplementation(async () => ({
    data: {
      data: ids.map((id) => ({ id, title: `Track ${id}`, cover: null, artistId: 'a1' })),
      total: ids.length,
      page: 1,
      limit: 100,
    },
    response: new Response(null),
  }))

const onMutationError = vi.fn()
let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
    mutationCache: new MutationCache({ onError: onMutationError }),
  })
  api.POST.mockResolvedValue(ok)
  api.DELETE.mockResolvedValue(ok)
})

afterEach(() => {
  unmount()
  client.clear()
  for (const mock of [api.GET, api.POST, api.DELETE, onMutationError]) mock.mockReset()
})

/** Lets pending fetches and mutations settle inside React's act. */
const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

type Latest = { current?: LikeState }

/** Publishes the hook's state on every render. */
const Probe = ({ trackId, latest }: { trackId: string | null; latest: Latest }) => {
  latest.current = useTrackLike(trackId)
  return null
}

/** Renders the hook for a track and returns a reader of its latest state. */
const renderLike = async (trackId: string | null) => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe trackId={trackId} latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  await flush()
  return () => {
    if (!latest.current) throw new Error('useTrackLike did not render')
    return latest.current
  }
}

const toggle = async (read: () => LikeState) => {
  await act(async () => read().toggle())
  await flush()
}

describe('useTrackLike', () => {
  it('is not liked while the liked list is still loading', async () => {
    api.GET.mockReturnValue(new Promise<FetchResult>(() => undefined))
    const read = await renderLike('t1')
    expect(read().isLiked).toBe(false)
  })

  it('is liked when the track is among several liked ones', async () => {
    stubLiked(['t1', 't2'])
    const read = await renderLike('t2')
    expect(read().isLiked).toBe(true)
  })

  it('is not liked when only other tracks are liked', async () => {
    stubLiked(['t1'])
    const read = await renderLike('t9')
    expect(read().isLiked).toBe(false)
  })

  it('is never liked without a track, and its toggle sends nothing', async () => {
    stubLiked(['t1'])
    const read = await renderLike(null)
    expect(read().isLiked).toBe(false)
    await toggle(read)
    expect(api.POST).not.toHaveBeenCalled()
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('likes a track that is not liked yet', async () => {
    stubLiked([])
    const read = await renderLike('t1')
    await toggle(read)
    expect(api.POST).toHaveBeenCalledWith('/api/v1/tracks/{id}/like', {
      params: { path: { id: 't1' } },
    })
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('unlikes a liked track', async () => {
    stubLiked(['t1'])
    const read = await renderLike('t1')
    await toggle(read)
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/tracks/{id}/like', {
      params: { path: { id: 't1' } },
    })
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('reports a failed request as a mutation error', async () => {
    stubLiked([])
    api.POST.mockResolvedValue(failed)
    const read = await renderLike('t1')
    await toggle(read)
    expect(onMutationError).toHaveBeenCalledOnce()
  })

  it('refreshes only the liked list once the toggle settles', async () => {
    stubLiked([])
    client.setQueryData(['other'], 1)
    const read = await renderLike('t1')
    expect(api.GET).toHaveBeenCalledOnce()
    await toggle(read)
    expect(api.GET).toHaveBeenCalledTimes(2)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })

  it('reports no pending toggle at rest', async () => {
    stubLiked([])
    const read = await renderLike('t1')
    expect(read().isPending).toBe(false)
  })
})
