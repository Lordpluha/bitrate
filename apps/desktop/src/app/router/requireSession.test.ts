import { isRedirect } from '@tanstack/react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@/shared/api/queryClient'
import { ROUTES } from '@/shared/config/routes'
import { requireSession } from './requireSession'

const { fetchMe } = vi.hoisted(() => ({ fetchMe: vi.fn() }))

vi.mock('@/shared/api/queryClient', async () => {
  const { QueryClient } = await import('@tanstack/react-query')
  return { queryClient: new QueryClient() }
})

vi.mock('@/entities/session/api/sessionQuery', () => ({
  sessionQuery: {
    queryKey: ['session', 'me'],
    queryFn: fetchMe,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  },
}))

const SESSION_KEY = ['session', 'me']
const listener = { id: 'u1', username: 'listener' }

/** Runs the guard and returns the options of the redirect it threw. */
const redirectOf = async (run: () => unknown) => {
  try {
    await run()
  } catch (error) {
    if (isRedirect(error)) return error.options
    throw error
  }
  throw new Error('expected a redirect')
}

afterEach(() => {
  queryClient.clear()
  fetchMe.mockReset()
})

describe('requireSession', () => {
  it('lets a cached listener through without asking the API', async () => {
    queryClient.setQueryData(SESSION_KEY, listener)
    await expect(requireSession()).resolves.toBeUndefined()
    expect(fetchMe).not.toHaveBeenCalled()
  })

  it('lets a listener the API confirms through', async () => {
    fetchMe.mockResolvedValue(listener)
    await expect(requireSession()).resolves.toBeUndefined()
    expect(fetchMe).toHaveBeenCalledOnce()
  })

  it('checks again when a signed-out null is cached, so a fresh login passes', async () => {
    queryClient.setQueryData(SESSION_KEY, null)
    fetchMe.mockResolvedValue(listener)
    await expect(requireSession()).resolves.toBeUndefined()
    expect(fetchMe).toHaveBeenCalledOnce()
  })

  it('sends a signed-out visitor to login, replacing the history entry', async () => {
    fetchMe.mockResolvedValue(null)
    const options = await redirectOf(requireSession)
    expect(options).toMatchObject({ href: ROUTES.login, replace: true })
  })

  it('fails closed to login when the API is unreachable', async () => {
    fetchMe.mockRejectedValue(new Error('offline'))
    const options = await redirectOf(requireSession)
    expect(options).toMatchObject({ href: ROUTES.login, replace: true })
  })
})
