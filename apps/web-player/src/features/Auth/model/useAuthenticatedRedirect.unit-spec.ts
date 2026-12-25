import { ROUTES } from '@shared/routes'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type Router = { replace: ReturnType<typeof vi.fn> }

const mocks = vi.hoisted(() => {
  const router: Router = { replace: vi.fn() }
  return { GET: vi.fn(), router }
})

vi.mock('@shared/api/client', () => ({ clientFetchClient: { GET: mocks.GET } }))
vi.mock('next/navigation', () => ({ useRouter: () => mocks.router }))

import { useAuthenticatedRedirect } from './useAuthenticatedRedirect'

const user = { id: 'u1', username: 'maya' }

const answer = (status: number, data?: unknown) =>
  mocks.GET.mockResolvedValue({
    data,
    response: new Response(null, { status }),
  })

const settle = async () => {
  await waitFor(() => expect(mocks.GET).toHaveBeenCalled())
  await Promise.resolve()
  await Promise.resolve()
}

describe('useAuthenticatedRedirect', () => {
  afterEach(() => {
    mocks.GET.mockReset()
    mocks.router = { replace: vi.fn() }
  })

  it('sends a signed-in user to the main page', async () => {
    answer(200, user)

    renderHook(() => useAuthenticatedRedirect())

    expect(mocks.GET).toHaveBeenCalledWith('/api/v1/auth/me')
    await waitFor(() =>
      expect(mocks.router.replace).toHaveBeenCalledWith(ROUTES.main),
    )
  })

  it('keeps a signed-out user on the page', async () => {
    answer(401)

    renderHook(() => useAuthenticatedRedirect())
    await settle()

    expect(mocks.router.replace).not.toHaveBeenCalled()
  })

  it('stays when the API refuses even with a body', async () => {
    answer(401, { message: 'Unauthorized' })

    renderHook(() => useAuthenticatedRedirect())
    await settle()

    expect(mocks.router.replace).not.toHaveBeenCalled()
  })

  it('stays when an OK answer has no user', async () => {
    answer(200)

    renderHook(() => useAuthenticatedRedirect())
    await settle()

    expect(mocks.router.replace).not.toHaveBeenCalled()
  })

  it('stays when the session check fails', async () => {
    mocks.GET.mockRejectedValue(new Error('offline'))

    renderHook(() => useAuthenticatedRedirect())
    await settle()

    expect(mocks.router.replace).not.toHaveBeenCalled()
  })

  it('does not redirect after the page has gone', async () => {
    let resolve: (value: unknown) => void = () => {}
    mocks.GET.mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const { unmount } = renderHook(() => useAuthenticatedRedirect())

    unmount()
    resolve({ data: user, response: new Response(null, { status: 200 }) })
    await settle()

    expect(mocks.router.replace).not.toHaveBeenCalled()
  })

  it('checks again with a new router', async () => {
    answer(401)
    const { rerender } = renderHook(() => useAuthenticatedRedirect())
    await settle()

    const next: Router = { replace: vi.fn() }
    mocks.router = next
    rerender()

    await waitFor(() => expect(mocks.GET).toHaveBeenCalledTimes(2))
  })
})
