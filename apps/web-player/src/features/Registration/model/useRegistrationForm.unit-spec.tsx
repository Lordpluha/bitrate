import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type RegistrationInit = {
  body: {
    acceptLegal: boolean
    email: string
    password: string
    username: string
  }
}
type RegistrationOptions = Omit<
  UseMutationOptions<unknown, unknown, RegistrationInit>,
  'mutationFn'
>

const api = vi.hoisted(() => ({ POST: vi.fn() }))
const push = vi.hoisted(() => vi.fn())

/** Stands in for openapi-react-query: calls the fetch client and throws its error. */
vi.mock('@shared/api/client', async () => {
  const { useMutation } = await import('@tanstack/react-query')
  return {
    useMutation: (
      _method: 'post',
      path: string,
      options: RegistrationOptions,
    ) =>
      useMutation({
        ...options,
        mutationFn: async (init: RegistrationInit) => {
          const { data, error } = await api.POST(path, init)
          if (error) throw error
          return data
        },
      }),
  }
})
vi.mock('@shared/api/feedback', () => ({ showApiErrorToast: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

import { showApiErrorToast } from '@shared/api/feedback'
import { createI18n } from '@shared/i18n'
import { ROUTES } from '@shared/routes'
import { useRegistrationForm } from './useRegistrationForm'

const { t } = createI18n({ locale: 'en' })

const signUp = {
  acceptLegal: true,
  email: 'listener@example.com',
  fullName: 'Mira Sol',
  password: 'Str0ng!Passw0rd',
}

/** Toasts a failure unless the mutation opts out, like the app's query client does. */
const renderRegistration = () => {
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
  return {
    cacheToast,
    ...renderHook(() => useRegistrationForm(), { wrapper }),
  }
}

describe('useRegistrationForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('registers the account and asks to confirm the email', async () => {
    api.POST.mockResolvedValue({ data: { id: 'u1' } })
    const { result } = renderRegistration()

    await act(() => result.current.onSubmit(signUp))

    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/registration', {
      body: {
        acceptLegal: true,
        email: signUp.email,
        password: signUp.password,
        username: signUp.fullName,
      },
    })
    expect(push).toHaveBeenCalledWith(ROUTES.auth.verifyEmail(signUp.email))
  })

  it('explains a refused registration once, with its own fallback', async () => {
    const refusal = { message: 'Email already taken', statusCode: 409 }
    api.POST.mockResolvedValue({ error: refusal })
    const { cacheToast, result } = renderRegistration()

    await act(() => result.current.onSubmit(signUp))

    expect(showApiErrorToast).toHaveBeenCalledTimes(1)
    expect(showApiErrorToast).toHaveBeenCalledWith(
      refusal,
      t('auth.registration.failed'),
    )
    expect(cacheToast).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })
})
