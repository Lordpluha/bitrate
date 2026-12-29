import { afterEach, describe, expect, it, vi } from 'vitest'
import { reviseRelease, submitRelease, withdrawRelease } from './rights'
import {
  expectedUpdatedAt,
  foreignRelease,
  id,
  release,
  requestFor,
  respond,
  staleRelease,
} from './rights.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('submitRelease', () => {
  const input = { reviewed: true as const, expectedUpdatedAt }
  const submit = () => submitRelease({ id, input })
  const UNCONFIRMED = 'release.error.submitUnconfirmed'
  const submitted = { ...release, status: 'SUBMITTED' }

  it('posts the submission of this release', async () => {
    const post = respond('POST', 200, submitted)
    await expect(submit()).resolves.toEqual(submitted)
    expect(post).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/submit',
      requestFor(input),
    )
  })

  it('does not confirm a newer release that stayed a draft', async () => {
    respond('POST', 200, release)
    await expect(submit()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm a version that did not advance', async () => {
    respond('POST', 200, { ...staleRelease, status: 'SUBMITTED' })
    await expect(submit()).rejects.toThrow(UNCONFIRMED)
  })

  it('treats a 422 without blockers as unconfirmed', async () => {
    respond('POST', 422, undefined, { message: 'Unprocessable' })
    await expect(submit()).rejects.toThrow(UNCONFIRMED)
  })
})

describe.each([
  {
    name: 'withdrawRelease',
    write: withdrawRelease,
    path: '/api/v1/artists/me/releases/{id}/withdraw',
    action: 'withdraw',
  },
  {
    name: 'reviseRelease',
    write: reviseRelease,
    path: '/api/v1/artists/me/releases/{id}/revise',
    action: 'revise',
  },
])('$name', ({ write, path, action }) => {
  const input = { expectedUpdatedAt }
  const run = () => write({ id, input })

  it('posts to this release and confirms it back in draft', async () => {
    const post = respond('POST', 200, release)
    await expect(run()).resolves.toEqual(release)
    expect(post).toHaveBeenCalledWith(path, requestFor(input))
  })

  it('does not confirm a release outside draft', async () => {
    respond('POST', 200, { ...release, status: 'SUBMITTED' })
    await expect(run()).rejects.toThrow(`release.error.${action}Unconfirmed`)
  })

  it('does not confirm another release', async () => {
    respond('POST', 200, foreignRelease)
    await expect(run()).rejects.toThrow(`release.error.${action}Unconfirmed`)
  })

  it('explains a request the API rejected', async () => {
    respond('POST', 400, undefined, { message: 'Bad' })
    await expect(run()).rejects.toThrow(`release.error.${action}Invalid`)
  })

  it('explains a release that can no longer change state', async () => {
    respond('POST', 409, undefined, { message: 'Conflict' })
    await expect(run()).rejects.toThrow(`release.error.${action}Conflict`)
  })
})
