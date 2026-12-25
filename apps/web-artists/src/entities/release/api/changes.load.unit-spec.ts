import { afterEach, describe, expect, it, vi } from 'vitest'
import { getReleaseChanges, withdrawReleaseChanges } from './changes'
import {
  change,
  changeRequest,
  otherId,
  releaseId,
  requestId,
  respond,
} from './changes.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('getReleaseChanges', () => {
  const listed = { ...change, reviewerMessage: null }
  const load = () => getReleaseChanges(releaseId, new AbortController().signal)

  it('loads the changes of this release', async () => {
    const get = respond(200, { data: [listed] }, 'GET')
    const signal = new AbortController().signal

    await expect(getReleaseChanges(releaseId, signal)).resolves.toEqual([
      listed,
    ])
    expect(get).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/changes',
      { params: { path: { id: releaseId } }, signal },
    )
  })

  it('reports a release that is gone', async () => {
    respond(404, undefined, 'GET')
    await expect(load()).rejects.toThrow('release.error.gone')
  })

  it('reports a failed response even with a valid body', async () => {
    respond(500, { data: [listed] }, 'GET')
    await expect(load()).rejects.toThrow('releaseChanges.error.load')
  })

  it('reports a body that does not match the contract', async () => {
    respond(200, { data: [{ id: 'nope' }] }, 'GET')
    await expect(load()).rejects.toThrow('releaseChanges.error.load')
  })
})

describe('withdrawReleaseChanges', () => {
  const withdraw = () => withdrawReleaseChanges({ id: releaseId, requestId })

  it('withdraws this request and confirms it', async () => {
    const post = respond(200, changeRequest, 'POST')

    await expect(withdraw()).resolves.toEqual(changeRequest)
    expect(post).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/changes/{requestId}/withdraw',
      {
        params: { path: { id: releaseId, requestId } },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('does not confirm another request', async () => {
    respond(200, { ...changeRequest, id: otherId }, 'POST')
    await expect(withdraw()).rejects.toThrow('releaseChanges.error.unconfirmed')
  })

  it('does not confirm a body that does not match the contract', async () => {
    respond(200, { id: requestId }, 'POST')
    await expect(withdraw()).rejects.toThrow('releaseChanges.error.unconfirmed')
  })

  it('treats a rejected request as unconfirmed', async () => {
    respond(400, { message: 'Bad request' }, 'POST')
    await expect(withdraw()).rejects.toThrow('releaseChanges.error.unconfirmed')
  })

  it('explains a request that is no longer pending', async () => {
    respond(409, { code: 'errors.release.change_not_pending' }, 'POST')
    await expect(withdraw()).rejects.toThrow('releaseChanges.error.notPending')
  })
})
