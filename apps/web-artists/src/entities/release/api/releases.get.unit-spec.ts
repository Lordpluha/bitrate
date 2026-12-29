import { afterEach, describe, expect, it, vi } from 'vitest'
import { id, otherId, release, respond } from './contributors.fixture'
import { getRelease } from './releases'

const LOAD = 'release.error.loadRelease'
const load = () => getRelease(id, new AbortController().signal)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('getRelease', () => {
  it('requests the release by id with the caller signal and returns it', async () => {
    const get = respond('GET', 200, release)
    const { signal } = new AbortController()
    await expect(getRelease(id, signal)).resolves.toEqual(release)
    expect(get).toHaveBeenCalledWith('/api/v1/artists/me/releases/{id}', {
      params: { path: { id } },
      signal,
    })
  })

  it('reports a missing release as gone', async () => {
    respond('GET', 404, release)
    await expect(load()).rejects.toThrow('release.error.gone')
  })

  it('does not trust a release body sent with an error status', async () => {
    respond('GET', 500, release)
    await expect(load()).rejects.toThrow(LOAD)
  })

  it('rejects a body that is not a release', async () => {
    respond('GET', 200, { id })
    await expect(load()).rejects.toThrow(LOAD)
  })

  it('rejects a different release than the one requested', async () => {
    respond('GET', 200, { ...release, id: otherId })
    await expect(load()).rejects.toThrow(LOAD)
  })
})
