import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type CredentialsInit = { body: { email: string; password: string } }
type CredentialsOptions = Omit<
  UseMutationOptions<unknown, unknown, CredentialsInit>,
  'mutationFn'
>

const api = vi.hoisted(() => ({ POST: vi.fn() }))
const push = vi.hoisted(() => vi.fn())

/** Stands in for openapi-react-query: calls the fetch client and throws its error. */
vi.mock('@shared/api/client', async () => {
  const { useMutation } = await import('@tanstack/react-query')
  return {
    useMutation: (_method: 'post', path: string, options: CredentialsOptions) =>
      useMutation({
        ...options,
        mutationFn: async (init: CredentialsInit) => {
          const { data, error } = await api.POST(path, init)
          if (error) throw error
          return data
        },
      }),
  }
})
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}))

import { ROUTES } from '@shared/routes'
import { useLoginForm } from './useLoginForm'

const LOGIN = '/api/v1/auth/login'
const RESTORE = '/api/v1/auth/account/restore'
const credentials = {
  acceptLegal: true,
  email: 'listener@example.com',
  password: 'Str0ng!Passw0rd',
}

/** Toasts a failure unless the mutation opts out, like the app's query client does. */
const renderLogin = () => {
  const cacheToast = vi.fn()
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (!mutation.meta?.suppressErrorToast) cacheToast(error)
      },
    }),
  })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { cacheToast, ...renderHook(() => useLoginForm(), { wrapper }) }
}

/** Answers each endpoint with its own outcome. */
const answer = (
  outcomes: Record<string, { data?: unknown; error?: unknown }>,
) => api.POST.mockImplementation(async (path: string) => outcomes[path] ?? {})

describe('useLoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-21T10:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('opens the player after a successful sign-in', async () => {
    answer({ [LOGIN]: { data: { id: 'u1' } } })
    const { result } = renderLogin()

    await act(() => result.current.onSubmit(credentials))

    expect(api.POST).toHaveBeenCalledWith(LOGIN, {
      body: { email: credentials.email, password: credentials.password },
    })
    expect(push).toHaveBeenCalledWith(ROUTES.main)
  })

  it('asks for the second factor when the account needs one', async () => {
    answer({ [LOGIN]: { data: { requires2fa: true } } })
    const { result } = renderLogin()

    await act(() => result.current.onSubmit(credentials))

    expect(push).toHaveBeenCalledWith(ROUTES.auth.twoFactorLogin)
  })

  it('opens the player once a deleted account is kept', async () => {
    answer({ [RESTORE]: { data: { id: 'u1' } } })
    const { result } = renderLogin()

    await act(() => result.current.keepAccount(credentials))

    expect(api.POST).toHaveBeenCalledWith(RESTORE, expect.anything())
    expect(push).toHaveBeenCalledWith(ROUTES.main)
  })

  it('shows a rejected sign-in in the form alert, not as a global toast', async () => {
    answer({
      [LOGIN]: {
        error: { message: 'Invalid email or password', statusCode: 401 },
      },
    })
    const { cacheToast, result } = renderLogin()

    await act(() => result.current.onSubmit(credentials))

    await waitFor(() =>
      expect(result.current.failure?.message).toBe('Invalid email or password'),
    )
    expect(cacheToast).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })

  it('shows a failed restore in the form alert, not as a global toast', async () => {
    answer({ [RESTORE]: { error: { message: 'Restore window closed' } } })
    const { cacheToast, result } = renderLogin()

    await act(() => result.current.keepAccount(credentials))

    await waitFor(() =>
      expect(result.current.failure?.message).toBe('Restore window closed'),
    )
    expect(cacheToast).not.toHaveBeenCalled()
  })

  it('reports whichever attempt the listener made last', async () => {
    answer({
      [LOGIN]: { error: { code: 'errors.auth.account_deletion_pending' } },
      [RESTORE]: { error: { message: 'Restore window closed' } },
    })
    const { result } = renderLogin()

    await act(() => result.current.onSubmit(credentials))
    await waitFor(() =>
      expect(result.current.failure?.keepAccount).toBe('password'),
    )

    vi.setSystemTime(new Date('2026-12-21T10:00:05.000Z'))
    await act(() => result.current.keepAccount(credentials))

    await waitFor(() =>
      expect(result.current.failure?.message).toBe('Restore window closed'),
    )
  })
})
