import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useClearHistory } from './useClearHistory'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type ClearState = ReturnType<typeof useClearHistory>

const api = vi.hoisted(() => ({
  DELETE: vi.fn<(path: string) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  api.DELETE.mockResolvedValue({ response: new Response(null, { status: 204 }) })
})

afterEach(() => {
  unmount()
  client.clear()
  api.DELETE.mockReset()
})

type Latest = { current?: ClearState }

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useClearHistory()
  return null
}

/** Renders the hook and returns a reader of its latest state. */
const renderClear = async () => {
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
    if (!latest.current) throw new Error('useClearHistory did not render')
    return latest.current
  }
}

describe('useClearHistory', () => {
  it('deletes the whole listening history', async () => {
    const read = await renderClear()
    await act(() => read().mutateAsync())
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/history')
  })

  it('reloads every history list and nothing else once cleared', async () => {
    client.setQueryData(['history', 1], 'page')
    client.setQueryData(['history', 'pages'], 'pages')
    client.setQueryData(['other'], 1)
    const read = await renderClear()
    await act(() => read().mutateAsync())
    expect(client.getQueryState(['history', 1])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['history', 'pages'])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['other'])?.isInvalidated).toBe(false)
  })

  it('fails and keeps the history cached when the API refuses', async () => {
    api.DELETE.mockResolvedValue({ response: new Response(null, { status: 500 }) })
    client.setQueryData(['history', 1], 'page')
    const read = await renderClear()
    await act(() => expect(read().mutateAsync()).rejects.toMatchObject({ status: 500 }))
    expect(client.getQueryState(['history', 1])?.isInvalidated).toBe(false)
  })
})
