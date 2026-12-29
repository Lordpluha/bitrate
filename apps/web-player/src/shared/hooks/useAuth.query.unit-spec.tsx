import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { GET, pathname } = vi.hoisted(() => ({
  GET: vi.fn(),
  pathname: { current: '/main' as string | null },
}))

vi.mock('@shared/api/client', () => ({
  clientFetchClient: { GET, POST: vi.fn() },
}))
vi.mock('next/navigation', () => ({
  usePathname: () => pathname.current,
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
}))

import { useAuth } from './useAuth'

const meKey = ['auth', 'me']
const user = { email: 'maya@example.com', id: 'u1', username: 'maya' }

const respondWith = (status: number, data?: typeof user) =>
  GET.mockResolvedValue({ data, response: new Response(null, { status }) })

const renderAuth = (client = new QueryClient()) => {
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(() => useAuth(), { wrapper }) }
}

const flush = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

/** A cached user the hook must not refetch until something invalidates it explicitly. */
const renderWithStaleCachedUser = async () => {
  const client = new QueryClient()
  client.setQueryData(meKey, user)
  await client.invalidateQueries({ queryKey: meKey, refetchType: 'none' })
  const rendered = renderAuth(client)
  await flush()
  return rendered
}

describe('useAuth current-user query', () => {
  beforeEach(() => {
    GET.mockReset()
    pathname.current = '/main'
  })

  afterEach(() => {
    focusManager.setFocused(undefined)
    onlineManager.setOnline(true)
  })

  it('does not fetch the user on an auth page and stays loading', async () => {
    pathname.current = '/auth/login'
    respondWith(200, user)
    const { result } = renderAuth()

    await flush()

    expect(GET).not.toHaveBeenCalled()
    expect(result.current.isLoading).toBe(true)
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('fetches the user when the pathname is not known yet', async () => {
    pathname.current = null
    respondWith(200, user)
    const { result } = renderAuth()

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))
    expect(GET).toHaveBeenCalledTimes(1)
  })

  it('fails the query on a non-401 error without retrying', async () => {
    respondWith(500)
    const { client, result } = renderAuth()

    await waitFor(() =>
      expect(client.getQueryState(meKey)?.status).toBe('error'),
    )

    expect(GET).toHaveBeenCalledTimes(1)
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.user).toBeUndefined()
    expect(client.getQueryState(meKey)?.error).toBeInstanceOf(Error)
  })

  it('keeps a stale cached user on mount', async () => {
    respondWith(200, user)
    const { result } = await renderWithStaleCachedUser()

    expect(GET).not.toHaveBeenCalled()
    expect(result.current.user).toEqual(user)
    expect(result.current.isLoading).toBe(false)
  })

  it('does not refetch the user when the window regains focus', async () => {
    respondWith(200, user)
    await renderWithStaleCachedUser()

    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await flush()

    expect(GET).not.toHaveBeenCalled()
  })

  it('does not refetch the user when the network reconnects', async () => {
    respondWith(200, user)
    await renderWithStaleCachedUser()

    act(() => {
      onlineManager.setOnline(false)
      onlineManager.setOnline(true)
    })
    await flush()

    expect(GET).not.toHaveBeenCalled()
  })
})
