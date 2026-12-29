import type { ApiSchemas } from '@bitrate/contracts'
import { clientFetchClient } from '@shared/api/fetchClient'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { expectedUpdatedAt, id, release, respond } from './contributors.fixture'
import { identifierConflict, updateRelease } from './releases'

const UNCONFIRMED = 'release.error.updateUnconfirmed'
const input: ApiSchemas['UpdateReleaseDto'] = {
  title: '  Steel Ball Run ',
  expectedUpdatedAt,
}
const update = (patch: ApiSchemas['UpdateReleaseDto'] = input) =>
  updateRelease({ id, input: patch })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('identifierConflict', () => {
  it('maps a duplicate UPC or ISRC message to its catalog key', () => {
    expect(
      identifierConflict({
        message: 'This UPC is already used by another release',
      }),
    ).toBe('release.error.upcTaken')
    expect(
      identifierConflict({
        message: 'This ISRC is already used by another recording',
      }),
    ).toBe('release.error.isrcTaken')
  })

  it('ignores any other conflict', () => {
    expect(identifierConflict({ message: 'Version mismatch' })).toBeUndefined()
    expect(identifierConflict(undefined)).toBeUndefined()
  })
})

describe('updateRelease: request and failures', () => {
  it('patches the release and returns the confirmed draft', async () => {
    const patch = respond('PATCH', 200, release)
    await expect(update()).resolves.toEqual(release)
    expect(patch).toHaveBeenCalledWith('/api/v1/artists/me/releases/{id}', {
      params: { path: { id } },
      body: input,
      signal: expect.any(AbortSignal),
    })
  })

  it('reports a network failure as unconfirmed', async () => {
    vi.spyOn(clientFetchClient, 'PATCH').mockRejectedValue(
      new TypeError('offline'),
    )
    await expect(update()).rejects.toThrow(UNCONFIRMED)
  })

  it('reports a duplicate UPC conflict as fixable', async () => {
    respond('PATCH', 409, undefined, {
      message: 'This UPC is already used by another release',
    })
    await expect(update()).rejects.toThrow('release.error.upcTaken')
  })

  it('reports any other conflict as a stale version', async () => {
    respond('PATCH', 409, undefined, { message: 'Version mismatch' })
    await expect(update()).rejects.toThrow('release.error.stale')
  })

  it('reports a missing release as gone', async () => {
    respond('PATCH', 404, undefined)
    await expect(update()).rejects.toThrow('release.error.gone')
  })

  it('reports a rejected payload as invalid', async () => {
    respond('PATCH', 400, undefined)
    await expect(update()).rejects.toThrow('release.error.updateInvalid')
  })

  it('does not trust a release body sent with an error status', async () => {
    respond('PATCH', 500, release)
    await expect(update()).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a body that is not a release', async () => {
    respond('PATCH', 200, { id })
    await expect(update()).rejects.toThrow(UNCONFIRMED)
  })
})
