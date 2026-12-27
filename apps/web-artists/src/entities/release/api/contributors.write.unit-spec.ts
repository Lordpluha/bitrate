import { clientFetchClient } from '@shared/api/fetchClient'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { creditSelf, removeContributor } from './contributors'
import {
  contributorId,
  expectedUpdatedAt,
  id,
  otherId,
  participant,
  release,
  respond,
} from './contributors.fixture'

const stale = { ...release, updatedAt: expectedUpdatedAt }

afterEach(() => {
  vi.restoreAllMocks()
})

describe('removeContributor', () => {
  const remove = () =>
    removeContributor({ id, contributorId, expectedUpdatedAt })
  const UNCONFIRMED = 'release.error.removeContributorUnconfirmed'

  it('deletes the contributor and returns the advanced release', async () => {
    const del = respond('DELETE', 200, { release, contributorId })
    await expect(remove()).resolves.toEqual({ release, contributorId })
    expect(del).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/contributors/{contributorId}',
      {
        params: { path: { id, contributorId } },
        body: { expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it.each([
    ['a body off the contract', { release }],
    ['another contributor', { release, contributorId: otherId }],
    ['a release that did not advance', { release: stale, contributorId }],
  ])('does not confirm %s', async (_label, body) => {
    respond('DELETE', 200, body)
    await expect(remove()).rejects.toThrow(UNCONFIRMED)
  })

  it('explains a rejected removal', async () => {
    respond('DELETE', 400, undefined, { message: 'Bad request' })
    await expect(remove()).rejects.toThrow(
      'release.error.removeContributorInvalid',
    )
  })

  it('reports an unconfirmed removal when the request fails', async () => {
    vi.spyOn(clientFetchClient, 'DELETE').mockRejectedValue(new Error('down'))
    await expect(remove()).rejects.toThrow(UNCONFIRMED)
  })
})

describe('creditSelf', () => {
  const credit = () => creditSelf({ id, expectedUpdatedAt })
  const UNCONFIRMED = 'release.error.creditSelfUnconfirmed'

  it('credits the artist and returns the advanced release', async () => {
    const post = respond('POST', 200, { release, participant })
    await expect(credit()).resolves.toEqual({ release, participant })
    expect(post).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/contributors/self',
      {
        params: { path: { id } },
        body: { expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it.each([
    ['a body off the contract', { release }],
    ['a release that did not advance', { release: stale, participant }],
  ])('does not confirm %s', async (_label, body) => {
    respond('POST', 200, body)
    await expect(credit()).rejects.toThrow(UNCONFIRMED)
  })

  it.each([
    [400, 'release.error.creditSelfInvalid'],
    [409, 'release.error.creditSelfConflict'],
  ])('explains status %i', async (status, message) => {
    respond('POST', status, undefined, { message: 'failed' })
    await expect(credit()).rejects.toThrow(message)
  })
})
