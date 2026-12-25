import { clientFetchClient } from '@shared/api/fetchClient'
import { ARTIST_SESSION_EVENT } from '@shared/auth/accountSelection'
import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderAccountHook } from './account.fixture'
import { useManageArtistAccounts } from './accounts'
import {
  otherAccountId,
  respondAccounts,
  savedAccounts,
  savedAccountsKey,
  savedArtistId,
  stubLocation,
} from './accounts.fixture'

type Action = Parameters<
  ReturnType<typeof useManageArtistAccounts>['mutate']
>[0]

const otherKey = ['artist-account', 'artist-2', 'saved-accounts'] as const
let location: ReturnType<typeof stubLocation>

beforeEach(() => {
  localStorage.clear()
  location = stubLocation()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function manage(action: Action) {
  const rendered = renderAccountHook(() =>
    useManageArtistAccounts(savedArtistId),
  )
  rendered.queryClient.setQueryData(savedAccountsKey, savedAccounts)
  rendered.queryClient.setQueryData(otherKey, savedAccounts)
  rendered.result.current.mutate(action)
  // `idle` is not pending either, so wait for a settled status explicitly.
  await waitFor(() =>
    expect(['success', 'error']).toContain(rendered.result.current.status),
  )
  return rendered
}

const writeOptions = (artistId: string) => ({
  params: { path: { artistId } },
  signal: expect.any(AbortSignal),
})

const announced = () => localStorage.getItem(ARTIST_SESSION_EVENT)

describe('useManageArtistAccounts: add', () => {
  it('signs the current account aside and opens the login form', async () => {
    respondAccounts('POST', 204, undefined)
    const { result } = await manage({ kind: 'add' })

    expect(result.current.isSuccess).toBe(true)
    expect(clientFetchClient.POST).toHaveBeenCalledOnce()
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/auth/accounts/current',
      { signal: expect.any(AbortSignal) },
    )
    expect(location.assign).toHaveBeenCalledWith(
      '/login?addAccount=1&next=%2Fdashboard',
    )
    expect(location.replace).not.toHaveBeenCalled()
  })

  it('stays on the page when the account cannot be saved', async () => {
    respondAccounts('POST', 409, undefined)
    const { result } = await manage({ kind: 'add' })

    expect(result.current.error?.message).toBe('account.switcher.failed')
    expect(clientFetchClient.POST).toHaveBeenCalledOnce()
    expect(location.assign).not.toHaveBeenCalled()
  })
})

describe('useManageArtistAccounts: switch', () => {
  it('switches, tells other tabs and reloads the dashboard', async () => {
    respondAccounts('POST', 204, undefined)
    const { result } = await manage({ kind: 'switch', id: otherAccountId })

    expect(result.current.isSuccess).toBe(true)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/auth/accounts/{artistId}/switch',
      writeOptions(otherAccountId),
    )
    expect(JSON.parse(announced() ?? '{}')).toMatchObject({ kind: 'changed' })
    expect(location.replace).toHaveBeenCalledWith('/dashboard')
    expect(location.assign).not.toHaveBeenCalled()
  })

  it.each([200, 404])(
    'stays put when the switch answers %i',
    async (status) => {
      respondAccounts('POST', status, undefined)
      const { result } = await manage({ kind: 'switch', id: otherAccountId })

      expect(result.current.error?.message).toBe('account.switcher.unavailable')
      expect(clientFetchClient.POST).toHaveBeenCalledOnce()
      expect(announced()).toBeNull()
      expect(location.replace).not.toHaveBeenCalled()
    },
  )
})

describe('useManageArtistAccounts: remove', () => {
  it('forgets the account and refreshes only this artist list', async () => {
    respondAccounts('DELETE', 204, undefined)
    const post = respondAccounts('POST', 204, undefined)
    const { result, queryClient } = await manage({
      kind: 'remove',
      id: otherAccountId,
    })

    expect(result.current.isSuccess).toBe(true)
    expect(post).not.toHaveBeenCalled()
    expect(clientFetchClient.DELETE).toHaveBeenCalledWith(
      '/api/v1/artists/auth/accounts/{artistId}',
      writeOptions(otherAccountId),
    )
    expect(queryClient.getQueryState(savedAccountsKey)?.isInvalidated).toBe(
      true,
    )
    expect(queryClient.getQueryState(otherKey)?.isInvalidated).toBe(false)
    expect(location.assign).not.toHaveBeenCalled()
    expect(location.replace).not.toHaveBeenCalled()
  })

  it.each([200, 404])(
    'keeps the list when removal answers %i',
    async (status) => {
      respondAccounts('DELETE', status, undefined)
      const { result, queryClient } = await manage({
        kind: 'remove',
        id: otherAccountId,
      })

      expect(result.current.error?.message).toBe('account.switcher.failed')
      expect(clientFetchClient.DELETE).toHaveBeenCalledOnce()
      expect(queryClient.getQueryState(savedAccountsKey)?.isInvalidated).toBe(
        false,
      )
    },
  )
})
