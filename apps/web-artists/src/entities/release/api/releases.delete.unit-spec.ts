import { clientFetchClient } from '@shared/api/fetchClient'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { expectedUpdatedAt, id, respond } from './contributors.fixture'
import { deleteRelease } from './releases'

const UNCONFIRMED = 'release.error.deleteUnconfirmed'
const input = { expectedUpdatedAt }
const remove = () => deleteRelease({ id, input })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('deleteRelease', () => {
  it('deletes the release with its draft version on an explicit 204', async () => {
    const del = respond('DELETE', 204, undefined)
    await expect(remove()).resolves.toBeUndefined()
    expect(del).toHaveBeenCalledWith('/api/v1/artists/me/releases/{id}', {
      params: { path: { id } },
      body: input,
      signal: expect.any(AbortSignal),
    })
  })

  it('reports a network failure as unconfirmed', async () => {
    vi.spyOn(clientFetchClient, 'DELETE').mockRejectedValue(
      new TypeError('offline'),
    )
    await expect(remove()).rejects.toThrow(UNCONFIRMED)
  })

  it('reports a version conflict as stale', async () => {
    respond('DELETE', 409, undefined)
    await expect(remove()).rejects.toThrow('release.error.deleteStale')
  })

  it('reports a missing release as gone', async () => {
    respond('DELETE', 404, undefined)
    await expect(remove()).rejects.toThrow('release.error.gone')
  })

  it('does not confirm any other success status', async () => {
    respond('DELETE', 200, undefined)
    await expect(remove()).rejects.toThrow(UNCONFIRMED)
  })
})
