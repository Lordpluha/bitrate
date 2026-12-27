import { clientFetchClient } from '@shared/api/fetchClient'
import { ARTIST_SESSION_EVENT } from '@shared/auth/accountSelection'
import { artistSessionCheck } from '@shared/auth/artistSessionCheck'
import { act, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  dashboardArtist,
  renderAuth,
  resetRouter,
  respond,
  router,
} from './useAuth.fixture'

vi.mock(
  '@tanstack/react-router',
  async () => (await import('./useAuth.router.fixture')).routerModule,
)

const cachedKey = ['releases', 'artist-2']

function signedOutNotice(): string | undefined {
  const raw = localStorage.getItem(ARTIST_SESSION_EVENT)
  return raw ? (JSON.parse(raw) as { kind: string }).kind : undefined
}

beforeEach(() => {
  localStorage.clear()
  resetRouter('/dashboard', dashboardArtist)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useAuth logout', () => {
  it('signs out, leaves the workspace and then forgets private data', async () => {
    respond('POST', {})
    const clearSession = vi.spyOn(artistSessionCheck, 'clear')
    const { result, queryClient } = renderAuth()
    queryClient.setQueryData(cachedKey, ['private'])
    let dataWhileNavigating: unknown
    router.navigate.mockImplementation(async () => {
      dataWhileNavigating = queryClient.getQueryData(cachedKey)
    })

    act(() => result.current.logout())

    await waitFor(() => expect(router.invalidate).toHaveBeenCalled())
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/auth/logout',
    )
    expect(signedOutNotice()).toBe('signed-out')
    expect(clearSession).toHaveBeenCalled()
    expect(router.navigate).toHaveBeenCalledWith({
      to: '/login',
      replace: true,
    })
    expect(dataWhileNavigating).toEqual(['private'])
    expect(queryClient.getQueryData(cachedKey)).toBeUndefined()
    expect(router.clearCache).toHaveBeenCalled()
    expect(result.current.logoutError).toBeNull()
  })

  it('reports pending while the API signs the artist out', async () => {
    let finish: (value: unknown) => void = () => {}
    vi.spyOn(clientFetchClient, 'POST').mockReturnValue(
      new Promise((resolve) => {
        finish = resolve
      }) as never,
    )
    const { result } = renderAuth()

    expect(result.current.isLoggingOut).toBe(false)
    act(() => result.current.logout())
    await waitFor(() => expect(result.current.isLoggingOut).toBe(true))

    await act(async () => finish({ data: {}, error: undefined }))
    await waitFor(() => expect(result.current.isLoggingOut).toBe(false))
  })

  it('stays signed in and shows an error when the API refuses', async () => {
    respond('POST', undefined, { message: 'Server error' })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const clearSession = vi.spyOn(artistSessionCheck, 'clear')
    const { result, queryClient } = renderAuth()
    queryClient.setQueryData(cachedKey, ['private'])

    act(() => result.current.logout())

    await waitFor(() =>
      expect(result.current.logoutError).toBe('shell.signOutFailed'),
    )
    expect(logged).toHaveBeenCalledWith('Logout error:', expect.any(Error))
    expect(signedOutNotice()).toBeUndefined()
    expect(clearSession).not.toHaveBeenCalled()
    expect(router.navigate).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(cachedKey)).toEqual(['private'])
    expect(result.current.isAuthenticated).toBe(true)
  })
})
