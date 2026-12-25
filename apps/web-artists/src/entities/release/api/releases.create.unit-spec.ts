import { clientFetchClient } from '@shared/api/fetchClient'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CreateReleaseValues } from '../model/release.schema'
import { release, respond } from './contributors.fixture'
import { createRelease } from './releases'

const UNCONFIRMED = 'release.error.createUnconfirmed'
const input: CreateReleaseValues = {
  title: ' Steel Ball Run  ',
  type: 'SINGLE',
}
const create = (values: CreateReleaseValues = input) => createRelease(values)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('createRelease', () => {
  it('posts the draft and returns the confirmed release', async () => {
    const post = respond('POST', 201, release)
    await expect(create()).resolves.toEqual(release)
    expect(post).toHaveBeenCalledWith('/api/v1/artists/me/releases', {
      body: input,
      signal: expect.any(AbortSignal),
    })
  })

  it('reports a network failure as unconfirmed', async () => {
    vi.spyOn(clientFetchClient, 'POST').mockRejectedValue(
      new TypeError('offline'),
    )
    await expect(create()).rejects.toThrow(UNCONFIRMED)
  })

  it('reports a rejected payload as invalid', async () => {
    respond('POST', 400, release)
    await expect(create()).rejects.toThrow('release.error.createInvalid')
  })

  it('does not trust a release body sent with an error status', async () => {
    respond('POST', 500, release)
    await expect(create()).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a body that is not a release', async () => {
    respond('POST', 201, { title: 'Steel Ball Run' })
    await expect(create()).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a release that is not a draft', async () => {
    respond('POST', 201, { ...release, status: 'READY' })
    await expect(create()).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a title other than the trimmed one sent', async () => {
    respond('POST', 201, { ...release, title: 'Stone Ocean' })
    await expect(create()).rejects.toThrow(UNCONFIRMED)
  })

  it('confirms a compilation created as a compilation', async () => {
    const saved = { ...release, type: 'COMPILATION' }
    respond('POST', 201, saved)
    await expect(create({ ...input, type: 'COMPILATION' })).resolves.toEqual(
      saved,
    )
  })

  it('expects every other requested type to start as a single', async () => {
    respond('POST', 201, release)
    await expect(create({ ...input, type: 'ALBUM' })).resolves.toEqual(release)
  })

  it('rejects a type other than the expected one', async () => {
    respond('POST', 201, { ...release, type: 'COMPILATION' })
    await expect(create()).rejects.toThrow(UNCONFIRMED)
  })
})
