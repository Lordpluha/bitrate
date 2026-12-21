import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { useFriendActions } from './useFriendActions'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type ApiCall = (path: string, init: unknown) => Promise<FetchResult>
type FriendActions = ReturnType<typeof useFriendActions>
type ActionName = keyof FriendActions

const api = vi.hoisted(() => ({
  POST: vi.fn<ApiCall>(),
  DELETE: vi.fn<ApiCall>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const ok: FetchResult = { response: new Response(null, { status: 204 }) }
const failed: FetchResult = { response: new Response(null, { status: 500 }) }

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  api.POST.mockResolvedValue(ok)
  api.DELETE.mockResolvedValue(ok)
})

afterEach(() => {
  unmount()
  client.clear()
  api.POST.mockReset()
  api.DELETE.mockReset()
})

type Latest = { current?: FriendActions }

/** Publishes the hook's actions on every render. */
const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useFriendActions()
  return null
}

/** Renders the hook and returns a reader of its latest actions. */
const renderActions = async () => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe latest={latest} />
      </QueryClientProvider>,
    )
  })
  unmount = () => act(() => root.unmount())
  return () => {
    if (!latest.current) throw new Error('useFriendActions did not render')
    return latest.current
  }
}

/** Runs one action to completion and returns what it rejected with, if anything. */
const run = async (name: ActionName, id: string) => {
  const read = await renderActions()
  let outcome: unknown
  await act(async () => {
    outcome = await read()
      [name].mutateAsync(id)
      .catch((error: unknown) => error)
  })
  return outcome
}

type Case = { name: ActionName; method: 'POST' | 'DELETE'; path: string; init: unknown }

const cases: Case[] = [
  {
    name: 'send',
    method: 'POST',
    path: '/api/v1/users/{id}/friend-request',
    init: { params: { path: { id: 'x1' } } },
  },
  {
    name: 'accept',
    method: 'POST',
    path: '/api/v1/friend-requests/{id}/accept',
    init: { params: { path: { id: 'x1' } } },
  },
  {
    name: 'decline',
    method: 'POST',
    path: '/api/v1/friend-requests/{id}/decline',
    init: { params: { path: { id: 'x1' } } },
  },
  {
    name: 'cancel',
    method: 'DELETE',
    path: '/api/v1/friend-requests/{id}',
    init: { params: { path: { id: 'x1' } } },
  },
  {
    name: 'remove',
    method: 'DELETE',
    path: '/api/v1/me/friends/{userId}',
    init: { params: { path: { userId: 'x1' } } },
  },
]

describe('useFriendActions', () => {
  it.each(cases)(
    '$name calls $method $path for the given id',
    async ({ name, method, path, init }) => {
      await expect(run(name, 'x1')).resolves.toBeUndefined()
      expect(api[method]).toHaveBeenCalledOnce()
      expect(api[method]).toHaveBeenCalledWith(path, init)
    },
  )

  it.each(cases)('$name fails when the API refuses', async ({ name, method }) => {
    api[method].mockResolvedValue(failed)
    const outcome = await run(name, 'x1')
    expect(outcome).toBeInstanceOf(ApiError)
    expect((outcome as ApiError).status).toBe(500)
  })

  it.each(cases)('$name refreshes only the social data on success', async ({ name }) => {
    client.setQueryData(['social', 'friends'], [])
    client.setQueryData(['other'], 1)
    await run(name, 'x1')
    expect(client.getQueryState(['social', 'friends'])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })

  it('leaves the social data alone when an action fails', async () => {
    client.setQueryData(['social', 'friends'], [])
    api.POST.mockResolvedValue(failed)
    await run('send', 'x1')
    expect(client.getQueryState(['social', 'friends'])?.isInvalidated).toBe(false)
  })
})
