import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useArtistProfile } from './account'
import {
  artistId,
  profileKey,
  renderAccountHook,
  respond,
  savedProfile,
} from './account.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useArtistProfile', () => {
  it('loads the profile into the artist profile cache entry', async () => {
    respond('GET', 200, savedProfile)
    const { result, queryClient } = renderAccountHook(() =>
      useArtistProfile(artistId),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(savedProfile)
    expect(queryClient.getQueryData(profileKey)).toEqual(savedProfile)
  })

  it('lets the query cancel the request', async () => {
    respond('GET', 200, savedProfile)
    const { result } = renderAccountHook(() => useArtistProfile(artistId))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/me/profile',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('reports a load failure when the API refuses, even with a profile body', async () => {
    vi.spyOn(clientFetchClient, 'GET').mockResolvedValue({
      data: savedProfile,
      error: undefined,
      response: new Response(null, { status: 500 }),
    } as never)
    const { result } = renderAccountHook(() => useArtistProfile(artistId))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('profile.error.load')
  })

  it('reports a load failure when the response is not a profile', async () => {
    respond('GET', 200, { id: 'nope' })
    const { result } = renderAccountHook(() => useArtistProfile(artistId))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('profile.error.load')
  })
})
