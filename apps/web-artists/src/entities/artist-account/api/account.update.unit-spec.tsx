import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useUpdateProfile } from './account'
import {
  artistId,
  expectedUpdatedAt,
  failNetwork,
  profileKey,
  renderAccountHook,
  respond,
  savedProfile,
} from './account.fixture'

const input = { username: 'stone.ocean', expectedUpdatedAt }

afterEach(() => {
  vi.restoreAllMocks()
})

async function update() {
  const rendered = renderAccountHook(() => useUpdateProfile(artistId))
  rendered.result.current.mutate({ input })
  // An idle mutation is not pending either, so wait for an outcome instead.
  await waitFor(() =>
    expect(['success', 'error']).toContain(rendered.result.current.status),
  )
  return rendered
}

async function updateFailure() {
  const { result } = await update()
  expect(result.current.isError).toBe(true)
  return result.current.error?.message
}

describe('useUpdateProfile', () => {
  it('sends the edits once and caches the newer profile', async () => {
    respond('PATCH', 200, savedProfile)
    const { result, queryClient } = await update()

    expect(result.current.data).toEqual(savedProfile)
    expect(queryClient.getQueryData(profileKey)).toEqual(savedProfile)
    expect(clientFetchClient.PATCH).toHaveBeenCalledOnce()
    expect(clientFetchClient.PATCH).toHaveBeenCalledWith(
      '/api/v1/artists/me/profile',
      { body: input, signal: expect.any(AbortSignal) },
    )
  })

  it('reports a lost request as unconfirmed', async () => {
    failNetwork('PATCH')
    expect(await updateFailure()).toBe('profile.error.unconfirmed')
  })

  it('names a taken handle', async () => {
    respond('PATCH', 409, { code: 'errors.artist_profile.username_taken' })
    expect(await updateFailure()).toBe('profile.error.handleTaken')
  })

  it.each([
    ['another conflict code', { code: 'errors.release.stale' }],
    ['a conflict without a code', { message: 'Conflict' }],
  ])('treats %s as a stale form', async (_label, body) => {
    respond('PATCH', 409, body)
    expect(await updateFailure()).toBe('profile.error.stale')
  })

  it('reports rejected input as invalid', async () => {
    respond('PATCH', 400, savedProfile)
    expect(await updateFailure()).toBe('profile.error.invalid')
  })

  it('does not trust a newer profile in an error response', async () => {
    respond('PATCH', 500, savedProfile)
    expect(await updateFailure()).toBe('profile.error.unconfirmed')
  })

  it('does not confirm a response that is not a profile', async () => {
    respond('PATCH', 200, { id: 'nope' })
    expect(await updateFailure()).toBe('profile.error.unconfirmed')
  })

  it.each([
    ['the same version', expectedUpdatedAt],
    ['an older version', '2026-10-05T14:50:29.000Z'],
  ])('does not confirm %s', async (_label, updatedAt) => {
    respond('PATCH', 200, { ...savedProfile, updatedAt })
    const { result, queryClient } = await update()

    expect(result.current.error?.message).toBe('profile.error.unconfirmed')
    expect(clientFetchClient.PATCH).toHaveBeenCalledOnce()
    expect(queryClient.getQueryData(profileKey)).toBeUndefined()
  })
})
