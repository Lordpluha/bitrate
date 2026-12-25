import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const post = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: { POST: post } }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))

import { ROUTES } from '@shared/routes'
import { useDeleteAccount } from './useDeleteAccount'

/** Toasts a failure unless the mutation opts out, like the app's query client does. */
const renderDelete = () => {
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
  return { cacheToast, ...renderHook(() => useDeleteAccount(), { wrapper }) }
}

describe('useDeleteAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('leaves for the landing page and reloads the server view after deleting', async () => {
    post.mockResolvedValue({ response: new Response(null, { status: 204 }) })
    const { result } = renderDelete()

    await act(() => result.current.mutateAsync('secret'))

    expect(router.replace).toHaveBeenCalledWith(ROUTES.landing)
    expect(router.refresh).toHaveBeenCalledTimes(1)
  })

  it('keeps a refused deletion out of the global error toast', async () => {
    post.mockResolvedValue({ response: new Response(null, { status: 403 }) })
    const { cacheToast, result } = renderDelete()

    await act(async () => {
      await expect(result.current.mutateAsync('wrong')).rejects.toThrow(
        'Failed to delete the account',
      )
    })

    expect(cacheToast).not.toHaveBeenCalled()
    expect(router.replace).not.toHaveBeenCalled()
    expect(router.refresh).not.toHaveBeenCalled()
  })
})
