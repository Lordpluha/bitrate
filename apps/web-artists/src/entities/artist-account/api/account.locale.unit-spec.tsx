import { clientFetchClient } from '@shared/api/fetchClient'
import type { Locale } from '@shared/i18n'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useSetAccountLocale } from './account'
import {
  artistId,
  failNetwork,
  profileKey,
  renderAccountHook,
  respond,
  savedProfile,
} from './account.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

async function setLocale(locale: Locale) {
  const rendered = renderAccountHook(() => useSetAccountLocale(artistId))
  rendered.result.current.mutate(locale)
  // An idle mutation is not pending either, so wait for an outcome instead.
  await waitFor(() =>
    expect(['success', 'error']).toContain(rendered.result.current.status),
  )
  return rendered
}

const failureOf = async (locale: Locale) =>
  (await setLocale(locale)).result.current.error?.message

describe('useSetAccountLocale', () => {
  it('stores the language and caches the returned profile', async () => {
    const stored = { ...savedProfile, locale: 'uk' as const }
    respond('PUT', 200, stored)
    const { result, queryClient } = await setLocale('uk')

    expect(result.current.data).toEqual(stored)
    expect(queryClient.getQueryData(profileKey)).toEqual(stored)
    expect(clientFetchClient.PUT).toHaveBeenCalledWith(
      '/api/v1/artists/me/profile/locale',
      { body: { locale: 'uk' }, signal: expect.any(AbortSignal) },
    )
  })

  it('reports a lost request as an account failure', async () => {
    failNetwork('PUT')
    expect(await failureOf('uk')).toBe('settings.language.accountFailed')
  })

  it('reports a refused request even with a matching profile', async () => {
    vi.spyOn(clientFetchClient, 'PUT').mockResolvedValue({
      data: { ...savedProfile, locale: 'pl' },
      error: undefined,
      response: new Response(null, { status: 500 }),
    } as never)
    expect(await failureOf('pl')).toBe('settings.language.accountFailed')
  })

  it('reports a response that is not a profile', async () => {
    respond('PUT', 200, { locale: 'pl' })
    expect(await failureOf('pl')).toBe('settings.language.accountFailed')
  })

  it('reports a profile that kept another language', async () => {
    respond('PUT', 200, savedProfile)
    const { queryClient, result } = await setLocale('pl')

    expect(result.current.error?.message).toBe(
      'settings.language.accountFailed',
    )
    expect(queryClient.getQueryData(profileKey)).toBeUndefined()
  })
})
