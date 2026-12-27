import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Settings, settingsQuery } from './settingsQuery'
import { useUpdateSettings } from './useUpdateSettings'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type UpdateState = ReturnType<typeof useUpdateSettings>

const api = vi.hoisted(() => ({
  PUT: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const stored: Settings = {
  language: 'en',
  streamingQuality: 'normal',
  normalizeVolume: false,
  autoplay: false,
  explicitContent: true,
  privateSession: false,
  showListeningActivity: true,
  followersVisible: true,
  publicPlaylistsOnProfile: true,
}

/** The server's answer differs from the optimistic merge, so the tests can tell them apart. */
const saved: Settings = { ...stored, autoplay: true, normalizeVolume: true }

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
  unmount()
  client.clear()
  api.PUT.mockReset()
})

/** A PUT that stays pending until the test settles it. */
const deferPut = () => {
  let settle: (result: FetchResult) => void = () => undefined
  api.PUT.mockReturnValue(
    new Promise((resolve) => {
      settle = resolve
    }),
  )
  return (result: FetchResult) => act(async () => settle(result))
}

const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

type Latest = { current?: UpdateState }

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useUpdateSettings()
  return null
}

/** Renders the hook and returns a reader of its latest state. */
const renderUpdate = async () => {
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
    if (!latest.current) throw new Error('useUpdateSettings did not render')
    return latest.current
  }
}

const cached = () => client.getQueryData(settingsQuery.queryKey)

describe('useUpdateSettings', () => {
  it("sends the change and caches the server's answer", async () => {
    client.setQueryData(settingsQuery.queryKey, stored)
    api.PUT.mockResolvedValue({ data: saved, response: new Response(null) })
    const read = await renderUpdate()
    await act(() => expect(read().mutateAsync({ autoplay: true })).resolves.toEqual(saved))
    expect(api.PUT).toHaveBeenCalledWith('/api/v1/me/settings', { body: { autoplay: true } })
    expect(cached()).toEqual(saved)
  })

  it('shows the change at once, before the server answers', async () => {
    client.setQueryData(settingsQuery.queryKey, stored)
    const settle = deferPut()
    const read = await renderUpdate()
    act(() => read().mutate({ autoplay: true }))
    await flush()
    expect(cached()).toEqual({ ...stored, autoplay: true })
    await settle({ data: saved, response: new Response(null) })
  })

  it('leaves the cache empty while saving when no settings were loaded', async () => {
    const settle = deferPut()
    const read = await renderUpdate()
    act(() => read().mutate({ autoplay: true }))
    await flush()
    expect(cached()).toBeUndefined()
    await settle({ data: saved, response: new Response(null) })
  })

  it('puts the previous settings back when saving fails', async () => {
    client.setQueryData(settingsQuery.queryKey, stored)
    api.PUT.mockResolvedValue({ response: new Response(null, { status: 500 }) })
    const read = await renderUpdate()
    await act(() =>
      expect(read().mutateAsync({ autoplay: true })).rejects.toMatchObject({ status: 500 }),
    )
    expect(cached()).toEqual(stored)
  })

  it('does not cancel other queries that are loading', async () => {
    const other = client.fetchQuery({
      queryKey: ['other'],
      queryFn: () => new Promise(() => undefined),
    })
    other.catch(() => undefined)
    api.PUT.mockResolvedValue({ data: saved, response: new Response(null) })
    const read = await renderUpdate()
    await act(() => read().mutateAsync({ autoplay: true }))
    expect(client.getQueryState(['other'])?.fetchStatus).toBe('fetching')
  })
})
