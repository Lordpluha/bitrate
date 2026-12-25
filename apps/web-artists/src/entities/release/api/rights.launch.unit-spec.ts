import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cancelPremiere,
  publishRelease,
  republishRelease,
  unpublishRelease,
} from './rights'
import {
  expectedUpdatedAt,
  foreignRelease,
  id,
  release,
  requestFor,
  respond,
} from './rights.fixture'

const input = { expectedUpdatedAt }

afterEach(() => {
  vi.restoreAllMocks()
})

describe('publishRelease', () => {
  const publish = () => publishRelease({ id, input })
  const UNCONFIRMED = 'release.error.publishUnconfirmed'

  it.each(['PUBLISHING', 'SCHEDULED'])(
    'confirms a release reported %s',
    async (status) => {
      const post = respond('POST', 200, { ...release, status })
      await expect(publish()).resolves.toEqual({ ...release, status })
      expect(post).toHaveBeenCalledWith(
        '/api/v1/artists/me/releases/{id}/publish',
        requestFor(input),
      )
    },
  )

  it('does not confirm a release in another status', async () => {
    respond('POST', 200, { ...release, status: 'READY' })
    await expect(publish()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm another release', async () => {
    respond('POST', 200, { ...foreignRelease, status: 'PUBLISHING' })
    await expect(publish()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm a response of another shape', async () => {
    respond('POST', 200, { status: 'PUBLISHING' })
    await expect(publish()).rejects.toThrow(UNCONFIRMED)
  })

  it('explains invalid and conflicting requests', async () => {
    respond('POST', 400, undefined, { message: 'Bad' })
    await expect(publish()).rejects.toThrow('release.error.publishInvalid')
    respond('POST', 409, undefined, { message: 'Conflict' })
    await expect(publish()).rejects.toThrow('release.error.publishConflict')
  })
})

describe.each([
  {
    name: 'cancelPremiere',
    write: cancelPremiere,
    path: '/api/v1/artists/me/releases/{id}/publish/cancel',
    expected: 'READY',
    other: 'SCHEDULED',
    action: 'cancel',
  },
  {
    name: 'unpublishRelease',
    write: unpublishRelease,
    path: '/api/v1/artists/me/releases/{id}/unpublish',
    expected: 'UNPUBLISHED',
    other: 'RELEASED',
    action: 'unpublish',
  },
  {
    name: 'republishRelease',
    write: republishRelease,
    path: '/api/v1/artists/me/releases/{id}/republish',
    expected: 'RELEASED',
    other: 'UNPUBLISHED',
    action: 'republish',
  },
])('$name', ({ write, path, expected, other, action }) => {
  const run = () => write({ id, input })

  it(`posts to this release and confirms it ${expected}`, async () => {
    const post = respond('POST', 200, { ...release, status: expected })
    await expect(run()).resolves.toEqual({ ...release, status: expected })
    expect(post).toHaveBeenCalledWith(path, requestFor(input))
  })

  it('does not confirm a release in another status', async () => {
    respond('POST', 200, { ...release, status: other })
    await expect(run()).rejects.toThrow(`release.error.${action}Unconfirmed`)
  })

  it('does not confirm another release', async () => {
    respond('POST', 200, { ...foreignRelease, status: expected })
    await expect(run()).rejects.toThrow(`release.error.${action}Unconfirmed`)
  })

  it('does not confirm a response of another shape', async () => {
    respond('POST', 200, { status: expected })
    await expect(run()).rejects.toThrow(`release.error.${action}Unconfirmed`)
  })

  it('explains invalid and conflicting requests', async () => {
    respond('POST', 400, undefined, { message: 'Bad' })
    await expect(run()).rejects.toThrow(`release.error.${action}Invalid`)
    respond('POST', 409, undefined, { message: 'Conflict' })
    await expect(run()).rejects.toThrow(`release.error.${action}Conflict`)
  })
})
