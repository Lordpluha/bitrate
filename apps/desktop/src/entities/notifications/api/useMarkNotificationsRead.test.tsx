import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMarkNotificationsRead } from './useMarkNotificationsRead'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type MarkState = ReturnType<typeof useMarkNotificationsRead>

const api = vi.hoisted(() => ({
  PUT: vi.fn<(path: string, init?: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const refused: FetchResult = { response: new Response(null, { status: 500 }) }

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  api.PUT.mockResolvedValue({ response: new Response(null, { status: 204 }) })
  client.setQueryData(['notifications'], { data: [], unread: 1 })
  client.setQueryData(['other'], 1)
})

afterEach(() => {
  unmount()
  client.clear()
  api.PUT.mockReset()
})

type Latest = { current?: MarkState }

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useMarkNotificationsRead()
  return null
}

/** Renders the hook and returns a reader of its latest state. */
const renderMark = async () => {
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
    if (!latest.current) throw new Error('useMarkNotificationsRead did not render')
    return latest.current
  }
}

const invalidated = (key: readonly unknown[]) => client.getQueryState(key)?.isInvalidated

describe('useMarkNotificationsRead', () => {
  it('marks the given notification read', async () => {
    const read = await renderMark()
    await act(() => read().markOne.mutateAsync('n1'))
    expect(api.PUT).toHaveBeenCalledWith('/api/v1/me/notifications/{id}/read', {
      params: { path: { id: 'n1' } },
    })
  })

  it('marks every notification read', async () => {
    const read = await renderMark()
    await act(() => read().markAll.mutateAsync())
    expect(api.PUT).toHaveBeenCalledWith('/api/v1/me/notifications/read-all')
  })

  it('reloads only the notifications after marking one', async () => {
    const read = await renderMark()
    await act(() => read().markOne.mutateAsync('n1'))
    expect(invalidated(['notifications'])).toBe(true)
    expect(invalidated(['other'])).toBe(false)
  })

  it('reloads only the notifications after marking all', async () => {
    const read = await renderMark()
    await act(() => read().markAll.mutateAsync())
    expect(invalidated(['notifications'])).toBe(true)
    expect(invalidated(['other'])).toBe(false)
  })

  it('fails without reloading when marking one is refused', async () => {
    api.PUT.mockResolvedValue(refused)
    const read = await renderMark()
    await act(() => expect(read().markOne.mutateAsync('n1')).rejects.toMatchObject({ status: 500 }))
    expect(invalidated(['notifications'])).toBe(false)
  })

  it('fails without reloading when marking all is refused', async () => {
    api.PUT.mockResolvedValue(refused)
    const read = await renderMark()
    await act(() => expect(read().markAll.mutateAsync()).rejects.toMatchObject({ status: 500 }))
    expect(invalidated(['notifications'])).toBe(false)
  })
})
