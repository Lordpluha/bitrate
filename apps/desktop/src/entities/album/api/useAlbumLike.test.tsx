import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAlbumLike } from './useAlbumLike'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type ApiCall = (path: string, init: unknown) => Promise<FetchResult>
type LikeState = ReturnType<typeof useAlbumLike>

const api = vi.hoisted(() => ({
  GET: vi.fn<ApiCall>(),
  POST: vi.fn<ApiCall>(),
  DELETE: vi.fn<ApiCall>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ok: FetchResult = { response: new Response(null, { status: 204 }) }
const failed: FetchResult = { response: new Response(null, { status: 500 }) }

/** The library holds the given saved albums. */
const stubLiked = (ids: string[]) =>
  api.GET.mockImplementation(async () => ({
    data: {
      data: ids.map((id) => ({ id, title: id, artistId: 'ar1' })),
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

/**
 * Lets pending fetches and mutations settle inside React's act. React Query delivers observer
 * updates on a zero-delay timer, so several timer turns are yielded, not just one.
 */
const flush = () =>
  act(async () => {
    for (let turn = 0; turn < 5; turn += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  })

type Latest = { current?: LikeState }

/** Publishes the hook's state on every render. */
const Probe = ({ albumId, latest }: { albumId: string; latest: Latest }) => {
  latest.current = useAlbumLike(albumId)
  return null
}

/** Renders the hook for an album and returns a reader of its latest state. */
const renderLike = async (albumId: string) => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe albumId={albumId} latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  await flush()
  return () => {
    if (!latest.current) throw new Error('useAlbumLike did not render')
    return latest.current
  }
}

describe('useAlbumLike', () => {
  it('is not liked while the library is still loading', async () => {
    api.GET.mockReturnValue(new Promise<FetchResult>(() => undefined))
    const read = await renderLike('a1')
    expect(read().isLiked).toBe(false)
  })

  it('is liked when the album is among several saved ones', async () => {
    stubLiked(['a1', 'a2'])
    const read = await renderLike('a2')
    expect(read().isLiked).toBe(true)
  })

  it('is not liked when only other albums are saved', async () => {
    stubLiked(['a1'])
    const read = await renderLike('a9')
    expect(read().isLiked).toBe(false)
  })

  it('saves an album that is not liked yet', async () => {
    stubLiked([])
    const read = await renderLike('a1')
    await act(async () => read().toggle())
    await flush()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/albums/{id}/like', {
      params: { path: { id: 'a1' } },
    })
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('removes a liked album', async () => {
    stubLiked(['a1'])
    const read = await renderLike('a1')
    await act(async () => read().toggle())
    await flush()
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/albums/{id}/like', {
      params: { path: { id: 'a1' } },
    })
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('reports a failed request as a mutation error', async () => {
    stubLiked([])
    api.POST.mockResolvedValue(failed)
    const read = await renderLike('a1')
    await act(async () => read().toggle())
    await flush()
    expect(onMutationError).toHaveBeenCalledOnce()
  })

  it('refetches only the saved albums once the toggle settles', async () => {
    stubLiked([])
    client.setQueryData(['other'], 1)
    const read = await renderLike('a1')
    expect(api.GET).toHaveBeenCalledOnce()
    await act(async () => read().toggle())
    await flush()
    expect(api.GET).toHaveBeenCalledTimes(2)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })

  it('reports no pending toggle at rest', async () => {
    stubLiked([])
    const read = await renderLike('a1')
    expect(read().isPending).toBe(false)
  })
})
