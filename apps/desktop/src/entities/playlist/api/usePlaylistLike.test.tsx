import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePlaylistLike } from './usePlaylistLike'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type ApiCall = (path: string, init: unknown) => Promise<FetchResult>
type LikeState = ReturnType<typeof usePlaylistLike>

const api = vi.hoisted(() => ({
  GET: vi.fn<ApiCall>(),
  POST: vi.fn<ApiCall>(),
  DELETE: vi.fn<ApiCall>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ok: FetchResult = { response: new Response(null, { status: 204 }) }
const failed: FetchResult = { response: new Response(null, { status: 500 }) }

/** The listener has saved the given playlists. */
const stubLiked = (ids: string[]) =>
  api.GET.mockImplementation(async () => ({
    data: {
      data: ids.map((id) => ({ id, title: `Playlist ${id}`, userId: 'u2' })),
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
const Probe = ({ playlistId, latest }: { playlistId: string; latest: Latest }) => {
  latest.current = usePlaylistLike(playlistId)
  return null
}

/** Renders the hook for a playlist and returns a reader of its latest state. */
const renderLike = async (playlistId: string) => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe playlistId={playlistId} latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  await flush()
  return () => {
    if (!latest.current) throw new Error('usePlaylistLike did not render')
    return latest.current
  }
}

const toggle = async (read: () => LikeState) => {
  await act(async () => read().toggle())
  await flush()
}

describe('usePlaylistLike', () => {
  it('is not liked while the liked list is still loading', async () => {
    api.GET.mockReturnValue(new Promise<FetchResult>(() => undefined))
    const read = await renderLike('p1')
    expect(read().isLiked).toBe(false)
  })

  it('is liked when the playlist is among several saved ones', async () => {
    stubLiked(['p1', 'p2'])
    const read = await renderLike('p2')
    expect(read().isLiked).toBe(true)
  })

  it('is not liked when only other playlists are saved', async () => {
    stubLiked(['p1'])
    const read = await renderLike('p9')
    expect(read().isLiked).toBe(false)
  })

  it('saves a playlist that is not liked yet', async () => {
    stubLiked([])
    const read = await renderLike('p1')
    await toggle(read)
    expect(api.POST).toHaveBeenCalledWith('/api/v1/playlists/{id}/like', {
      params: { path: { id: 'p1' } },
    })
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('removes a liked playlist', async () => {
    stubLiked(['p1'])
    const read = await renderLike('p1')
    await toggle(read)
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/playlists/{id}/like', {
      params: { path: { id: 'p1' } },
    })
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('reports a failed request as a mutation error', async () => {
    stubLiked([])
    api.POST.mockResolvedValue(failed)
    const read = await renderLike('p1')
    await toggle(read)
    expect(onMutationError).toHaveBeenCalledOnce()
  })

  it('refreshes the playlists once the toggle settles', async () => {
    stubLiked([])
    client.setQueryData(['playlists', 'mine'], [])
    client.setQueryData(['other'], 1)
    const read = await renderLike('p1')
    expect(api.GET).toHaveBeenCalledOnce()
    await toggle(read)
    expect(api.GET).toHaveBeenCalledTimes(2)
    expect(client.getQueryState(['playlists', 'mine'])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })

  it('reports no pending toggle at rest', async () => {
    stubLiked([])
    const read = await renderLike('p1')
    expect(read().isPending).toBe(false)
  })
})
