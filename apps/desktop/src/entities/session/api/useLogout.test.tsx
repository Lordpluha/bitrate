import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/shared/config/routes'
import { useLogout } from './useLogout'

type FetchResult = { data?: unknown; error?: unknown; response: Response }
type LogoutState = ReturnType<typeof useLogout>
type PlayerStub = { pause: () => void }

const mocks = vi.hoisted(() => ({
  POST: vi.fn<(path: string) => Promise<FetchResult>>(),
  navigate: vi.fn<(options: unknown) => Promise<void>>(),
  getPlayerElement: vi.fn<() => PlayerStub | null>(),
  clearPlaySessions: vi.fn<() => void>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: { POST: mocks.POST } }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('@/entities/player/model/playerElement', () => ({
  getPlayerElement: mocks.getPlayerElement,
}))
vi.mock('@/entities/player/api/playSessions', () => ({
  clearPlaySessions: mocks.clearPlaySessions,
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let client: QueryClient
let unmount: () => void = () => undefined

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  mocks.POST.mockResolvedValue({ response: new Response(null, { status: 204 }) })
  mocks.navigate.mockResolvedValue(undefined)
  mocks.getPlayerElement.mockReturnValue(null)
})

afterEach(() => {
  unmount()
  client.clear()
  for (const mock of Object.values(mocks)) mock.mockReset()
})

type Latest = { current?: LogoutState }

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useLogout()
  return null
}

/** Renders the hook and returns a reader of its latest state. */
const renderLogout = async () => {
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
    if (!latest.current) throw new Error('useLogout did not render')
    return latest.current
  }
}

describe('useLogout', () => {
  it('asks the API to end the session', async () => {
    const read = await renderLogout()
    await act(() => read().mutateAsync())
    expect(mocks.POST).toHaveBeenCalledWith('/api/v1/auth/logout')
  })

  it('stops playback, forgets play sessions and drops every cached answer', async () => {
    const player = { pause: vi.fn<() => void>() }
    mocks.getPlayerElement.mockReturnValue(player)
    client.setQueryData(['library', 'liked'], ['t1'])
    const read = await renderLogout()
    await act(() => read().mutateAsync())
    expect(player.pause).toHaveBeenCalledTimes(1)
    expect(mocks.clearPlaySessions).toHaveBeenCalledTimes(1)
    expect(client.getQueryData(['library', 'liked'])).toBeUndefined()
  })

  it('replaces the current screen with the login screen', async () => {
    const read = await renderLogout()
    await act(() => read().mutateAsync())
    expect(mocks.navigate).toHaveBeenCalledWith({ href: ROUTES.login, replace: true })
  })

  it('signs out locally when no player is mounted', async () => {
    const read = await renderLogout()
    await act(() => read().mutateAsync())
    expect(mocks.clearPlaySessions).toHaveBeenCalledTimes(1)
    expect(mocks.navigate).toHaveBeenCalledTimes(1)
  })

  it('still signs out locally when the API cannot be reached', async () => {
    mocks.POST.mockRejectedValue(new TypeError('Failed to fetch'))
    client.setQueryData(['library', 'liked'], ['t1'])
    const read = await renderLogout()
    await act(() => expect(read().mutateAsync()).rejects.toThrow('Failed to fetch'))
    expect(mocks.clearPlaySessions).toHaveBeenCalledTimes(1)
    expect(client.getQueryData(['library', 'liked'])).toBeUndefined()
    expect(mocks.navigate).toHaveBeenCalledWith({ href: ROUTES.login, replace: true })
  })
})
