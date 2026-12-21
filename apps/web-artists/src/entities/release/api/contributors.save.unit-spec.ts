import { clientFetchClient } from '@shared/api/fetchClient'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type ContributorRequest, saveContributor } from './contributors'
import {
  contributorId,
  expectedUpdatedAt,
  id,
  otherId,
  participant,
  release,
  respond,
} from './contributors.fixture'

const input: ContributorRequest['input'] = {
  displayName: '  Johnny Joestar ',
  roles: ['PRODUCER', 'PERFORMER'],
  expectedUpdatedAt,
}
const request: ContributorRequest = { id, input }
const UNCONFIRMED = 'release.error.contributorUnconfirmed'

const add = () => saveContributor(request)
const edit = () => saveContributor(request, contributorId)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('saveContributor: adding', () => {
  it('posts the new contributor and returns the confirmed result', async () => {
    const post = respond('POST', 201, { release, participant })
    const patch = respond('PATCH', 200, { release, participant })
    await expect(add()).resolves.toEqual({ release, participant })
    expect(patch).not.toHaveBeenCalled()
    expect(post).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/contributors',
      {
        params: { path: { id } },
        body: input,
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('accepts whichever id the API assigned to a new contributor', async () => {
    const created = { ...participant, id: otherId }
    respond('POST', 201, { release, participant: created })
    await expect(add()).resolves.toMatchObject({ participant: created })
  })

  it('does not confirm an add answered with 200 instead of 201', async () => {
    respond('POST', 200, { release, participant })
    await expect(add()).rejects.toThrow(UNCONFIRMED)
  })
})

describe('saveContributor: editing', () => {
  it('patches the existing contributor and returns the result', async () => {
    const patch = respond('PATCH', 200, { release, participant })
    const post = respond('POST', 201, { release, participant })
    await expect(edit()).resolves.toEqual({ release, participant })
    expect(post).not.toHaveBeenCalled()
    expect(patch).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/contributors/{contributorId}',
      {
        params: { path: { id, contributorId } },
        body: input,
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('does not confirm an edit answered with 201', async () => {
    respond('PATCH', 201, { release, participant })
    await expect(edit()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm an edit of a different contributor', async () => {
    respond('PATCH', 200, {
      release,
      participant: { ...participant, id: otherId },
    })
    await expect(edit()).rejects.toThrow(UNCONFIRMED)
  })
})

describe('saveContributor: failures', () => {
  it('reports an unconfirmed write when the request fails', async () => {
    vi.spyOn(clientFetchClient, 'POST').mockRejectedValue(new Error('down'))
    await expect(add()).rejects.toThrow(UNCONFIRMED)
  })

  it.each([
    [409, 'release.error.stale'],
    [404, 'release.error.contributorGone'],
    [400, 'release.error.contributorInvalid'],
  ])('explains status %i', async (status, message) => {
    respond('PATCH', status, undefined, { message: 'failed' })
    await expect(edit()).rejects.toThrow(message)
  })
})
