import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUserFollow } from './useUserFollow'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type ApiCall = (path: string, init: unknown) => Promise<FetchResult>
type FollowState = ReturnType<typeof useUserFollow>

const api = vi.hoisted(() => ({
  GET: vi.fn<ApiCall>(),
  POST: vi.fn<ApiCall>(),
  DELETE: vi.fn<ApiCall>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ok: FetchResult = { response: new Response(null, { status: 204 }) }
const failed: FetchResult = { response: new Response(null, { status: 500 }) }

/** The signed-in listener follows the given listeners. */
const stubFollowing = (ids: string[]) =>
  api.GET.mockImplementation(async () => ({
    data: {
      data: ids.map((id) => ({ id, username: id, avatar: null })),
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

type Latest = { current?: FollowState }

/** Publishes the hook's state on every render. */
const Probe = ({ userId, latest }: { userId: string; latest: Latest }) => {
  latest.current = useUserFollow(userId)
  return null
}

/** Renders the hook for a listener and returns a reader of its latest state. */
const renderFollow = async (userId: string) => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe userId={userId} latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  await flush()
  return () => {
    if (!latest.current) throw new Error('useUserFollow did not render')
    return latest.current
  }
}

describe('useUserFollow', () => {
  it('is not following while the follows are still loading', async () => {
    api.GET.mockReturnValue(new Promise<FetchResult>(() => undefined))
    const read = await renderFollow('u1')
    expect(read().isFollowing).toBe(false)
  })

  it('is following when the listener is among several followed ones', async () => {
    stubFollowing(['u1', 'u2'])
    const read = await renderFollow('u2')
    expect(read().isFollowing).toBe(true)
  })

  it('is not following when only other listeners are followed', async () => {
    stubFollowing(['u1'])
    const read = await renderFollow('u9')
    expect(read().isFollowing).toBe(false)
  })

  it('follows a listener who is not followed yet', async () => {
    stubFollowing([])
    const read = await renderFollow('u1')
    await act(async () => read().toggle())
    await flush()
    expect(api.POST).toHaveBeenCalledWith('/api/v1/users/{id}/follow', {
      params: { path: { id: 'u1' } },
    })
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('unfollows a followed listener', async () => {
    stubFollowing(['u1'])
    const read = await renderFollow('u1')
    await act(async () => read().toggle())
    await flush()
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/users/{id}/follow', {
      params: { path: { id: 'u1' } },
    })
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('reports a failed request as a mutation error', async () => {
    stubFollowing([])
    api.POST.mockResolvedValue(failed)
    const read = await renderFollow('u1')
    await act(async () => read().toggle())
    await flush()
    expect(onMutationError).toHaveBeenCalledOnce()
  })

  it('refreshes only the social data once the toggle settles', async () => {
    stubFollowing([])
    client.setQueryData(['other'], 1)
    const read = await renderFollow('u1')
    expect(api.GET).toHaveBeenCalledOnce()
    await act(async () => read().toggle())
    await flush()
    expect(api.GET).toHaveBeenCalledTimes(2)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })

  it('refreshes the social data even when the toggle fails', async () => {
    stubFollowing([])
    api.POST.mockResolvedValue(failed)
    const read = await renderFollow('u1')
    await act(async () => read().toggle())
    await flush()
    expect(api.GET).toHaveBeenCalledTimes(2)
  })

  it('reports no pending toggle at rest', async () => {
    stubFollowing([])
    const read = await renderFollow('u1')
    expect(read().isPending).toBe(false)
  })
})
