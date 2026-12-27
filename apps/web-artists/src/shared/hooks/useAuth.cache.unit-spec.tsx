import { focusManager, onlineManager } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  authKey,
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
  focusManager.setFocused(undefined)
  onlineManager.setOnline(true)
  vi.restoreAllMocks()
})

/** Loads the artist once, then marks the lookup stale without refetching it. */
async function loadedThenStale() {
  resetRouter('/legal/terms', null)
  const get = respond('GET', fetchedArtist)
  const rendered = renderAuth()
  await waitFor(() => expect(rendered.result.current.artist).toBeDefined())
  await rendered.queryClient.invalidateQueries({
    queryKey: authKey,
    refetchType: 'none',
  })
  return { ...rendered, get }
}

describe('useAuth session caching', () => {
  it('does not ask again when the window regains focus', async () => {
    const { get } = await loadedThenStale()

    await act(async () => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })

    expect(get).toHaveBeenCalledTimes(1)
  })

  it('does not ask again when the network reconnects', async () => {
    const { get } = await loadedThenStale()

    await act(async () => {
      onlineManager.setOnline(false)
      onlineManager.setOnline(true)
    })

    expect(get).toHaveBeenCalledTimes(1)
  })

  it('reuses the cached artist when another component mounts', async () => {
    const { get, queryClient, unmount } = await loadedThenStale()
    unmount()

    const remounted = renderAuth(queryClient)
    await act(async () => {})

    expect(get).toHaveBeenCalledTimes(1)
    expect(remounted.result.current.artist).toEqual(fetchedArtist)
  })
})
