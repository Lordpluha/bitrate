import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useArtistFollow } from './useArtistFollow'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type ApiCall = (path: string, init: unknown) => Promise<FetchResult>
type FollowState = ReturnType<typeof useArtistFollow>

const api = vi.hoisted(() => ({
  GET: vi.fn<ApiCall>(),
  POST: vi.fn<ApiCall>(),
  DELETE: vi.fn<ApiCall>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ok: FetchResult = { response: new Response(null, { status: 204 }) }
const failed: FetchResult = { response: new Response(null, { status: 500 }) }

/** The listener follows the given artists. */
const stubFollowed = (ids: string[]) =>
  api.GET.mockImplementation(async () => ({
    data: {
      data: ids.map((id) => ({ id, username: `user-${id}` })),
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

type Latest = { current?: FollowState }

/** Publishes the hook's state on every render. */
const Probe = ({ artistId, latest }: { artistId: string; latest: Latest }) => {
  latest.current = useArtistFollow(artistId)
  return null
}

/** Renders the hook for an artist and returns a reader of its latest state. */
const renderFollow = async (artistId: string) => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe artistId={artistId} latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  await flush()
  return () => {
    if (!latest.current) throw new Error('useArtistFollow did not render')
    return latest.current
  }
}

const toggle = async (read: () => FollowState) => {
  await act(async () => read().toggle())
  await flush()
}

describe('useArtistFollow', () => {
  it('is not following while the followed list is still loading', async () => {
    api.GET.mockReturnValue(new Promise<FetchResult>(() => undefined))
    const read = await renderFollow('ar1')
    expect(read().isFollowing).toBe(false)
  })

  it('is following when the artist is among several followed ones', async () => {
    stubFollowed(['ar1', 'ar2'])
    const read = await renderFollow('ar2')
    expect(read().isFollowing).toBe(true)
  })

  it('is not following when only other artists are followed', async () => {
    stubFollowed(['ar1'])
    const read = await renderFollow('ar9')
    expect(read().isFollowing).toBe(false)
  })

  it('follows an artist that is not followed yet', async () => {
    stubFollowed([])
    const read = await renderFollow('ar1')
    await toggle(read)
    expect(api.POST).toHaveBeenCalledWith('/api/v1/artists/{id}/follow', {
      params: { path: { id: 'ar1' } },
    })
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('unfollows a followed artist', async () => {
    stubFollowed(['ar1'])
    const read = await renderFollow('ar1')
    await toggle(read)
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/artists/{id}/follow', {
      params: { path: { id: 'ar1' } },
    })
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('reports a failed request as a mutation error', async () => {
    stubFollowed([])
    api.POST.mockResolvedValue(failed)
    const read = await renderFollow('ar1')
    await toggle(read)
    expect(onMutationError).toHaveBeenCalledOnce()
  })

  it('refetches only the followed artists once the toggle settles', async () => {
    stubFollowed([])
    client.setQueryData(['other'], 1)
    const read = await renderFollow('ar1')
    expect(api.GET).toHaveBeenCalledOnce()
    await toggle(read)
    expect(api.GET).toHaveBeenCalledTimes(2)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })

  it('reports no pending toggle at rest', async () => {
    stubFollowed([])
    const read = await renderFollow('ar1')
    expect(read().isPending).toBe(false)
  })
})
