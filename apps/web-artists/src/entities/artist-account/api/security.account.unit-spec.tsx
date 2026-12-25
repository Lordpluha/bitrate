import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAccountHook } from './account.fixture'
import { respondAccounts } from './accounts.fixture'
import { useDeleteAccount, usePasswordResetEmail } from './security'

afterEach(() => {
  vi.restoreAllMocks()
})

function failNetwork(method: 'POST' | 'DELETE') {
  return vi
    .spyOn(clientFetchClient, method)
    .mockRejectedValue(new TypeError('Failed to fetch'))
}

async function sendReset(email = 'artist@bitrate.me') {
  const { result } = renderAccountHook(() => usePasswordResetEmail())
  result.current.mutate(email)
  await waitFor(() => expect(result.current.isPending).toBe(false))
  return result
}

describe('usePasswordResetEmail', () => {
  it('sends the reset link to the given email', async () => {
    respondAccounts('POST', 204, undefined)
    const result = await sendReset('stone@bitrate.me')

    expect(result.current.isSuccess).toBe(true)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/auth/forgot-password',
      { body: { email: 'stone@bitrate.me' }, signal: expect.any(AbortSignal) },
    )
  })

  it('fails once without retrying when the API refuses', async () => {
    respondAccounts('POST', 500, undefined)
    const result = await sendReset()

    expect(result.current.error?.message).toBe('account.error.resetEmail')
    expect(clientFetchClient.POST).toHaveBeenCalledOnce()
  })

  it('fails with the reset message when the network is down', async () => {
    failNetwork('POST')
    const result = await sendReset()

    expect(result.current.error?.message).toBe('account.error.resetEmail')
  })
})

async function deleteAccount() {
  const { result } = renderAccountHook(() => useDeleteAccount())
  result.current.mutate()
  await waitFor(() => expect(result.current.isPending).toBe(false))
  return result
}

describe('useDeleteAccount', () => {
  it('deletes the signed-in account', async () => {
    respondAccounts('DELETE', 204, undefined)
    const result = await deleteAccount()

    expect(result.current.isSuccess).toBe(true)
    expect(clientFetchClient.DELETE).toHaveBeenCalledWith(
      '/api/v1/artists/me',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('fails once without retrying when the API refuses', async () => {
    respondAccounts('DELETE', 403, undefined)
    const result = await deleteAccount()

    expect(result.current.error?.message).toBe('account.error.deleteAccount')
    expect(clientFetchClient.DELETE).toHaveBeenCalledOnce()
  })

  it('fails with the delete message when the network is down', async () => {
    failNetwork('DELETE')
    const result = await deleteAccount()

    expect(result.current.error?.message).toBe('account.error.deleteAccount')
  })
})
