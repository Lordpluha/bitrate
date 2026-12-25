import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAccountHook } from './account.fixture'
import { useSavedArtistAccounts } from './accounts'
import {
  respondAccounts,
  savedAccounts,
  savedAccountsKey,
  savedArtistId,
} from './accounts.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function load() {
  const rendered = renderAccountHook(() =>
    useSavedArtistAccounts(savedArtistId),
  )
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

async function loadFailure() {
  const { result } = await load()
  expect(result.current.isError).toBe(true)
  expect(clientFetchClient.GET).toHaveBeenCalledOnce()
  return result.current.error?.message
}

const account = savedAccounts.accounts[0]

describe('useSavedArtistAccounts', () => {
  it('loads the saved accounts and caches them per artist', async () => {
    respondAccounts('GET', 200, savedAccounts)
    const { result, queryClient } = await load()

    expect(result.current.data).toEqual(savedAccounts)
    expect(queryClient.getQueryData(savedAccountsKey)).toEqual(savedAccounts)
    expect(clientFetchClient.GET).toHaveBeenCalledWith(
      '/api/v1/artists/auth/accounts',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('accepts the largest allowed list and limit', async () => {
    const full = {
      accounts: Array.from({ length: 6 }, () => account),
      limit: 10,
    }
    respondAccounts('GET', 200, full)
    const { result } = await load()
    expect(result.current.data).toEqual(full)
  })

  it('does not trust valid accounts in a failed response', async () => {
    respondAccounts('GET', 500, savedAccounts)
    expect(await loadFailure()).toBe('account.switcher.loadFailed')
  })

  it.each([
    ['more than six accounts', { accounts: Array(7).fill(account), limit: 3 }],
    ['a limit above ten', { ...savedAccounts, limit: 11 }],
    ['a zero limit', { ...savedAccounts, limit: 0 }],
    ['a fractional limit', { ...savedAccounts, limit: 2.5 }],
    [
      'an id that is not a UUID',
      { ...savedAccounts, accounts: [{ ...account, id: 'a1' }] },
    ],
    [
      'an account without a name',
      { ...savedAccounts, accounts: [{ ...account, username: undefined }] },
    ],
    [
      'an account without the current flag',
      { ...savedAccounts, accounts: [{ ...account, current: 'yes' }] },
    ],
    [
      'a missing avatar field',
      { ...savedAccounts, accounts: [{ ...account, avatar: undefined }] },
    ],
    ['no body', undefined],
  ])('rejects %s', async (_label, body) => {
    respondAccounts('GET', 200, body)
    expect(await loadFailure()).toBe('account.switcher.loadFailed')
  })
})
