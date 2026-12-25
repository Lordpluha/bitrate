import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { GET, POST, refresh, replace } = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('@shared/api/client', () => ({
  clientFetchClient: { GET, POST },
}))
vi.mock('next/navigation', () => ({
  usePathname: () => '/main',
  useRouter: () => ({ refresh, replace }),
}))

import { useAuth } from './useAuth'

const meKey = ['auth', 'me']
const user = { email: 'maya@example.com', id: 'u1', username: 'maya' }

const logoutRespondsWith = (status: number) =>
  POST.mockResolvedValue({ response: new Response(null, { status }) })

const renderSignedIn = () => {
  const client = new QueryClient()
  client.setQueryData(meKey, user)
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(() => useAuth(), { wrapper }) }
}

describe('useAuth logout', () => {
  beforeEach(() => {
    GET.mockReset()
    POST.mockReset()
    refresh.mockReset()
    replace.mockReset()
  })

  it.each([200, 401, 403])(
    'signs out locally and leaves for the landing when logout answers %i',
    async (status) => {
      logoutRespondsWith(status)
      const { client, result } = renderSignedIn()
      const onError = vi.fn()

      act(() => result.current.logout(undefined, { onError }))

      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
      expect(POST).toHaveBeenCalledWith('/api/v1/auth/logout')
      expect(replace).toHaveBeenCalledWith('/')
      expect(client.getQueryData(meKey)).toBeUndefined()
      expect(onError).not.toHaveBeenCalled()
    },
  )

  it('keeps the session and reports an error when logout fails', async () => {
    logoutRespondsWith(500)
    const { client, result } = renderSignedIn()
    const onError = vi.fn()

    act(() => result.current.logout(undefined, { onError }))

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error)
    expect(replace).not.toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
    expect(client.getQueryData(meKey)).toEqual(user)
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('reports the logout as pending until the request settles', async () => {
    let settle: (value: { response: Response }) => void = () => undefined
    POST.mockReturnValue(
      new Promise((resolve) => {
        settle = resolve
      }),
    )
    const { result } = renderSignedIn()

    act(() => result.current.logout())
    await waitFor(() => expect(result.current.isLogoutPending).toBe(true))

    await act(async () =>
      settle({ response: new Response(null, { status: 200 }) }),
    )
    await waitFor(() => expect(result.current.isLogoutPending).toBe(false))
  })
})
