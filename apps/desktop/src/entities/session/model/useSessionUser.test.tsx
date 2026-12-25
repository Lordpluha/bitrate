import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSessionUser } from './useSessionUser'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type SessionState = ReturnType<typeof useSessionUser>

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
  unmount()
  client.clear()
  api.GET.mockReset()
})

type Latest = { current?: SessionState }

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useSessionUser()
  return null
}

/** Renders the hook and returns what it gave on the latest render. */
const renderSessionUser = async () => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <Probe latest={latest} />
      </QueryClientProvider>,
    )
  })
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
  unmount = () => act(() => root.unmount())
  return latest.current
}

describe('useSessionUser', () => {
  it('returns null while the session is still loading', async () => {
    api.GET.mockReturnValue(new Promise(() => undefined))
    await expect(renderSessionUser()).resolves.toBeNull()
  })

  it('returns the signed-in listener from the session', async () => {
    const user = { id: 'u1', email: 'ann@example.com', username: 'ann' }
    api.GET.mockResolvedValue({ data: user, response: new Response(null, { status: 200 }) })
    await expect(renderSessionUser()).resolves.toEqual(user)
  })

  it('returns null when the listener is signed out', async () => {
    api.GET.mockResolvedValue({ response: new Response(null, { status: 401 }) })
    await expect(renderSessionUser()).resolves.toBeNull()
  })
})
