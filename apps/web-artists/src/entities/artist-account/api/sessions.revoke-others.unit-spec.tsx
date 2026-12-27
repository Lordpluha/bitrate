import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAccountHook } from './account.fixture'
import { respondAccounts } from './accounts.fixture'
import { useRevokeOtherSessions } from './sessions'
import {
  otherArtistSessionsKey,
  savedSessions,
  sessionsArtistId,
  sessionsKey,
} from './sessions.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function revokeOthers() {
  const rendered = renderAccountHook(() =>
    useRevokeOtherSessions(sessionsArtistId),
  )
  rendered.queryClient.setQueryData(sessionsKey, savedSessions)
  rendered.queryClient.setQueryData(otherArtistSessionsKey, savedSessions)
  rendered.result.current.mutate()
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

describe('useRevokeOtherSessions', () => {
  it('returns how many other devices were signed out', async () => {
    respondAccounts('POST', 200, { revoked: 2 })
    const { result } = await revokeOthers()

    expect(result.current.data).toBe(2)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/auth/sessions/revoke-others',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('refreshes only this artist device list once settled', async () => {
    respondAccounts('POST', 200, { revoked: 0 })
    const { result, queryClient } = await revokeOthers()

    expect(result.current.data).toBe(0)
    expect(queryClient.getQueryState(sessionsKey)?.isInvalidated).toBe(true)
    expect(
      queryClient.getQueryState(otherArtistSessionsKey)?.isInvalidated,
    ).toBe(false)
  })

  it('fails once without retrying when the API refuses', async () => {
    respondAccounts('POST', 500, { revoked: 2 })
    const { result, queryClient } = await revokeOthers()

    expect(result.current.error?.message).toBe('account.error.signOutOthers')
    expect(clientFetchClient.POST).toHaveBeenCalledOnce()
    expect(queryClient.getQueryState(sessionsKey)?.isInvalidated).toBe(true)
  })

  it('fails when an accepted response has no valid count', async () => {
    respondAccounts('POST', 200, { revoked: -1 })
    const { result } = await revokeOthers()

    expect(result.current.error?.message).toBe('account.error.signOutOthers')
  })

  it('fails with the same message when the network is down', async () => {
    vi.spyOn(clientFetchClient, 'POST').mockRejectedValue(
      new TypeError('Failed to fetch'),
    )
    const { result } = await revokeOthers()

    expect(result.current.error?.message).toBe('account.error.signOutOthers')
  })
})
