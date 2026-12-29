import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAccountHook } from './account.fixture'
import { respondAccounts } from './accounts.fixture'
import { useRevokeSession } from './sessions'
import {
  otherArtistSessionsKey,
  otherSessionId,
  savedSessions,
  sessionsArtistId,
  sessionsKey,
} from './sessions.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function revoke(id = otherSessionId) {
  const rendered = renderAccountHook(() => useRevokeSession(sessionsArtistId))
  rendered.queryClient.setQueryData(sessionsKey, savedSessions)
  rendered.queryClient.setQueryData(otherArtistSessionsKey, savedSessions)
  rendered.result.current.mutate(id)
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

describe('useRevokeSession', () => {
  it('signs out the chosen device', async () => {
    respondAccounts('DELETE', 204, undefined)
    const { result } = await revoke()

    expect(result.current.isSuccess).toBe(true)
    expect(clientFetchClient.DELETE).toHaveBeenCalledWith(
      '/api/v1/artists/auth/sessions/{id}',
      {
        params: { path: { id: otherSessionId } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('refreshes only this artist device list once settled', async () => {
    respondAccounts('DELETE', 204, undefined)
    const { queryClient } = await revoke()

    expect(queryClient.getQueryState(sessionsKey)?.isInvalidated).toBe(true)
    expect(
      queryClient.getQueryState(otherArtistSessionsKey)?.isInvalidated,
    ).toBe(false)
  })

  it('refreshes the device list after a failure too', async () => {
    respondAccounts('DELETE', 500, undefined)
    const { queryClient } = await revoke()

    expect(queryClient.getQueryState(sessionsKey)?.isInvalidated).toBe(true)
  })

  it('treats a device already signed out elsewhere as done', async () => {
    respondAccounts('DELETE', 404, undefined)
    const { result } = await revoke()

    expect(result.current.isSuccess).toBe(true)
  })

  it('refuses to sign out the device in use', async () => {
    respondAccounts('DELETE', 409, undefined)
    const { result } = await revoke()

    expect(result.current.error?.message).toBe('account.error.thisDevice')
  })

  it('fails once without retrying when the API refuses', async () => {
    respondAccounts('DELETE', 500, undefined)
    const { result } = await revoke()

    expect(result.current.error?.message).toBe('account.error.signOutFailed')
    expect(clientFetchClient.DELETE).toHaveBeenCalledOnce()
  })

  it('reports an unconfirmed sign-out when the network is down', async () => {
    vi.spyOn(clientFetchClient, 'DELETE').mockRejectedValue(
      new TypeError('Failed to fetch'),
    )
    const { result } = await revoke()

    expect(result.current.error?.message).toBe(
      'account.error.signOutUnconfirmed',
    )
  })
})
