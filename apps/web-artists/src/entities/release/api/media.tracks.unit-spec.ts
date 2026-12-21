import { afterEach, describe, expect, it, vi } from 'vitest'
import { removeTrack, renameTrack, reorderTracks } from './media'
import {
  expectedUpdatedAt,
  id,
  otherTrackId,
  release,
  respond,
  staleRelease,
  trackId,
} from './media.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('removeTrack', () => {
  const UNCONFIRMED = 'release.error.recordingRemoveUnconfirmed'
  const remove = () => removeTrack({ id, trackId, expectedUpdatedAt })

  it('deletes the recording and returns the confirmed result', async () => {
    const del = respond('DELETE', 200, { release, trackId })
    await expect(remove()).resolves.toEqual({ release, trackId })
    expect(del).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/tracks/{trackId}',
      {
        params: { path: { id, trackId } },
        body: { expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it.each([
    ['a body off the contract', { release }],
    ['another recording', { release, trackId: otherTrackId }],
    ['a release that did not advance', { release: staleRelease, trackId }],
  ])('does not confirm %s', async (_label, body) => {
    respond('DELETE', 200, body)
    await expect(remove()).rejects.toThrow(UNCONFIRMED)
  })

  it('explains a rejected removal', async () => {
    respond('DELETE', 400, undefined, { message: 'Bad request' })
    await expect(remove()).rejects.toThrow(
      'release.error.recordingRemoveInvalid',
    )
  })
})

describe('renameTrack', () => {
  const UNCONFIRMED = 'release.error.titleUnconfirmed'
  const rename = (title = '  Tusk  ') =>
    renameTrack({ id, trackId, title, expectedUpdatedAt })
  const renamed = { id: trackId, title: 'Tusk' }

  it('patches the title and confirms the trimmed result', async () => {
    const patch = respond('PATCH', 200, { release, track: renamed })
    await expect(rename()).resolves.toEqual({ release, track: renamed })
    expect(patch).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/tracks/{trackId}',
      {
        params: { path: { id, trackId } },
        body: { title: '  Tusk  ', expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it('drops fields outside the contract from the track', async () => {
    respond('PATCH', 200, { release, track: { ...renamed, hasAudio: true } })
    await expect(rename()).resolves.toEqual({ release, track: renamed })
  })

  it.each([
    ['a body off the contract', { track: renamed }],
    ['another recording', { release, track: { ...renamed, id: otherTrackId } }],
    ['another title', { release, track: { ...renamed, title: 'Rhiannon' } }],
    [
      'a release that did not advance',
      { release: staleRelease, track: renamed },
    ],
  ])('does not confirm %s', async (_label, body) => {
    respond('PATCH', 200, body)
    await expect(rename()).rejects.toThrow(UNCONFIRMED)
  })

  it('explains a rejected title', async () => {
    respond('PATCH', 400, undefined, { message: 'Bad request' })
    await expect(rename()).rejects.toThrow('release.error.titleInvalid')
  })
})

describe('reorderTracks', () => {
  const UNCONFIRMED = 'release.error.reorderUnconfirmed'
  const trackIds = [trackId, otherTrackId]
  const reorder = () => reorderTracks({ id, trackIds, expectedUpdatedAt })

  it('puts the running order and returns the confirmed result', async () => {
    const put = respond('PUT', 200, { release, trackIds })
    await expect(reorder()).resolves.toEqual({ release, trackIds })
    expect(put).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/tracks/order',
      {
        params: { path: { id } },
        body: { trackIds, expectedUpdatedAt },
        signal: expect.any(AbortSignal),
      },
    )
  })

  it.each([
    ['a body off the contract', { release }],
    ['another order', { release, trackIds: [otherTrackId, trackId] }],
    ['a release that did not advance', { release: staleRelease, trackIds }],
  ])('does not confirm %s', async (_label, body) => {
    respond('PUT', 200, body)
    await expect(reorder()).rejects.toThrow(UNCONFIRMED)
  })

  it.each([
    [422, 'release.error.reorderChanged'],
    [400, 'release.error.reorderInvalid'],
  ])('explains status %i', async (status, message) => {
    respond('PUT', status, undefined, { message: 'failed' })
    await expect(reorder()).rejects.toThrow(message)
  })
})
