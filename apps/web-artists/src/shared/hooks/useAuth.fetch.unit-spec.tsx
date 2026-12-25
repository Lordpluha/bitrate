import { clientFetchClient } from '@shared/api/fetchClient'
import { QueryClient } from '@tanstack/react-query'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  authKey,
  dashboardArtist,
  fetchedArtist,
  renderAuth,
  resetRouter,
  respond,
} from './useAuth.fixture'

vi.mock(
  '@tanstack/react-router',
  async () => (await import('./useAuth.router.fixture')).routerModule,
)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useAuth session lookup', () => {
  it.each([
    '/auth/callback',
    '/login',
    '/registration',
    '/verify-email',
    '/dashboard',
    '/dashboard/music',
    '',
  ])('does not ask who is signed in on %j', async (pathname) => {
    resetRouter(pathname, null)
    const get = respond('GET', fetchedArtist)
    const { result } = renderAuth()

    await Promise.resolve()
    expect(get).not.toHaveBeenCalled()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.isAuthenticated).toBe(false)
  })

  it.each(['/legal/terms', '/my/auth', '/dashboardish'])(
    'loads the signed-in artist on the public page %j',
    async (pathname) => {
      resetRouter(pathname, null)
      respond('GET', fetchedArtist)
      const { result, queryClient } = renderAuth()

      expect(result.current.isLoading).toBe(true)
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.artist).toEqual(fetchedArtist)
      expect(result.current.isAuthenticated).toBe(true)
      expect(queryClient.getQueryData(authKey)).toEqual(fetchedArtist)
      expect(clientFetchClient.GET).toHaveBeenCalledWith(
        '/api/v1/artists/auth/me',
      )
    },
  )

  it('stops loading without retrying when the API refuses', async () => {
    resetRouter('/legal/terms', null)
    const get = respond('GET', undefined, { message: 'Unauthorized' })
    const { result, queryClient } = renderAuth()

    await waitFor(() =>
      expect(queryClient.getQueryState(authKey)?.status).toBe('error'),
    )
    expect(queryClient.getQueryState(authKey)?.error?.message).toBe(
      'Failed to fetch artist',
    )
    expect(get).toHaveBeenCalledTimes(1)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('prefers the artist the dashboard guard already loaded', () => {
    resetRouter('/dashboard', dashboardArtist)
    const { result } = renderAuth()

    expect(result.current.artist).toEqual(dashboardArtist)
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('keeps the guard artist over a cached lookup', () => {
    resetRouter('/dashboard', dashboardArtist)
    const queryClient = new QueryClient()
    queryClient.setQueryData(authKey, fetchedArtist)
    const { result } = renderAuth(queryClient)

    expect(result.current.artist).toEqual(dashboardArtist)
  })

  it('falls back to the cached lookup outside the dashboard', () => {
    resetRouter('/login', null)
    const queryClient = new QueryClient()
    queryClient.setQueryData(authKey, fetchedArtist)
    const { result } = renderAuth(queryClient)

    expect(result.current.artist).toEqual(fetchedArtist)
    expect(result.current.isAuthenticated).toBe(true)
  })
})
