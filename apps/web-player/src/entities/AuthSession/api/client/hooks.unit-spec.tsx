import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), GET: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ clientFetchClient: api }))

import {
  useAuthSessions,
  useRevokeAuthSession,
  useRevokeOtherAuthSessions,
} from './hooks'

const session = {
  createdAt: '2026-01-01T00:00:00.000Z',
  current: true,
  expiresAt: null,
  id: 's1',
}

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

const renderWithClient = <TResult,>(hook: () => TResult) => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(hook, { wrapper }) }
}

beforeEach(() => {
  api.GET.mockResolvedValue(answer(200, [session]))
  api.DELETE.mockResolvedValue(answer(204))
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('useAuthSessions', () => {
  it('loads the active sessions by default', async () => {
    const { client, result } = renderWithClient(() => useAuthSessions())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([session])
    expect(api.GET).toHaveBeenCalledWith('/api/v1/auth/sessions', {})
    expect(client.getQueryData(['auth', 'sessions'])).toEqual([session])
  })

  it('keeps the sessions fresh for a minute', async () => {
    const { client, result } = renderWithClient(() => useAuthSessions())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const query = client
      .getQueryCache()
      .find({ queryKey: ['auth', 'sessions'] })
    expect(query?.isStale()).toBe(false)
  })

  it('does not ask the API while disabled', () => {
    const { result } = renderWithClient(() => useAuthSessions(false))

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('fails with the API status when the sessions cannot be read', async () => {
    api.GET.mockResolvedValue(answer(500, [session]))
    const { result } = renderWithClient(() => useAuthSessions())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toMatchObject({ status: 500 })
  })
})

describe('useRevokeAuthSession', () => {
  it('revokes the chosen session', async () => {
    const { result } = renderWithClient(useRevokeAuthSession)

    await act(() => result.current.mutateAsync('s1'))

    expect(api.DELETE).toHaveBeenCalledTimes(1)
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/auth/sessions/{id}', {
      params: { path: { id: 's1' } },
    })
  })

  it('sends an empty id when no session is given', async () => {
    const { result } = renderWithClient(useRevokeAuthSession)

    await act(() => result.current.mutateAsync(undefined))

    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/auth/sessions/{id}', {
      params: { path: { id: '' } },
    })
  })

  it('gives the error toast a single-session message', async () => {
    api.DELETE.mockResolvedValue(answer(500))
    const { client, result } = renderWithClient(useRevokeAuthSession)

    const outcome = await act(() =>
      result.current.mutateAsync('s1').catch((error: unknown) => error),
    )

    expect(outcome).toMatchObject({ status: 500 })
    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Could not revoke session',
    })
  })
})

describe('useRevokeOtherAuthSessions', () => {
  it('revokes every other session', async () => {
    const { result } = renderWithClient(useRevokeOtherAuthSessions)

    await act(() => result.current.mutateAsync(undefined))

    expect(api.DELETE).toHaveBeenCalledTimes(1)
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/auth/sessions', {})
  })

  it('gives the error toast an other-sessions message', async () => {
    const { client, result } = renderWithClient(useRevokeOtherAuthSessions)

    await act(() => result.current.mutateAsync(undefined))

    const [mutation] = client.getMutationCache().getAll()
    expect(mutation?.options.meta).toEqual({
      errorMessage: 'Could not revoke other sessions',
    })
  })
})

describe.each([
  { hook: useRevokeAuthSession, name: 'useRevokeAuthSession' },
  { hook: useRevokeOtherAuthSessions, name: 'useRevokeOtherAuthSessions' },
])('$name', ({ hook }) => {
  it('refreshes the active sessions after a revoke', async () => {
    const { client, result } = renderWithClient(hook)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(() => result.current.mutateAsync('s1'))

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['auth', 'sessions'] })
  })

  it('does not refresh the sessions when the revoke fails', async () => {
    api.DELETE.mockResolvedValue(answer(403))
    const { client, result } = renderWithClient(hook)
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    const outcome = await act(() =>
      result.current.mutateAsync('s1').catch((error: unknown) => error),
    )

    expect(outcome).toMatchObject({ status: 403 })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toMatchObject({ status: 403 })
    expect(invalidate).not.toHaveBeenCalled()
  })
})
