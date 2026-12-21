import { afterEach, describe, expect, it, vi } from 'vitest'
import { getContributor } from './contributors'
import {
  contributorId,
  id,
  otherId,
  participant,
  release,
  respond,
} from './contributors.fixture'

const signal = new AbortController().signal
const load = () => getContributor(id, contributorId, signal)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('getContributor', () => {
  it('returns the contributor the API confirms for this release', async () => {
    const get = respond('GET', 200, { release, participant })
    await expect(load()).resolves.toEqual({ release, participant })
    expect(get).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/contributors/{contributorId}',
      { params: { path: { id, contributorId } }, signal },
    )
  })

  it('reports a contributor that no longer exists', async () => {
    respond('GET', 404, undefined, { message: 'Not found' })
    await expect(load()).rejects.toThrow('release.error.contributorGone')
  })

  it('does not trust a body that arrived with a failed status', async () => {
    respond('GET', 500, { release, participant })
    await expect(load()).rejects.toThrow('release.error.loadContributor')
  })

  it('rejects a body that does not match the contract', async () => {
    respond('GET', 200, { release })
    await expect(load()).rejects.toThrow('release.error.loadContributor')
  })

  it('rejects a contributor of another release', async () => {
    respond('GET', 200, { release: { ...release, id: otherId }, participant })
    await expect(load()).rejects.toThrow('release.error.loadContributor')
  })

  it('rejects a different contributor than the one requested', async () => {
    respond('GET', 200, {
      release,
      participant: { ...participant, id: otherId },
    })
    await expect(load()).rejects.toThrow('release.error.loadContributor')
  })
})
