import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAccountHook } from './account.fixture'
import { respondAccounts } from './accounts.fixture'
import { useArtistSessions } from './sessions'
import {
  savedSessions,
  sessionsArtistId,
  sessionsKey,
} from './sessions.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function loadSessions() {
  const rendered = renderAccountHook(() => useArtistSessions(sessionsArtistId))
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

describe('useArtistSessions', () => {
  it('lists the signed-in devices under the artist sessions key', async () => {
    respondAccounts('GET', 200, savedSessions)
    const { result, queryClient } = await loadSessions()

    expect(result.current.data).toEqual(savedSessions)
    expect(queryClient.getQueryData(sessionsKey)).toEqual(savedSessions)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/auth/sessions',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('fails when the API refuses even with a list in the body', async () => {
    respondAccounts('GET', 500, savedSessions)
    const { result } = await loadSessions()

    expect(result.current.error?.message).toBe('account.error.loadSessions')
  })

  it('fails when an accepted response is not a session list', async () => {
    respondAccounts('GET', 200, [{ id: 'not-a-uuid' }])
    const { result } = await loadSessions()

    expect(result.current.error?.message).toBe('account.error.loadSessions')
  })
})
