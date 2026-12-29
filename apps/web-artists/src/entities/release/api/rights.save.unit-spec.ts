import type { ApiSchemas } from '@bitrate/contracts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveRights, saveSplits, saveTrackIsrc } from './rights'
import {
  contributorId,
  expectedUpdatedAt,
  foreignRelease,
  id,
  otherTrackId,
  release,
  requestFor,
  respond,
  staleRelease,
  trackId,
} from './rights.fixture'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('saveRights', () => {
  const input: ApiSchemas['UpdateReleaseRightsDto'] = {
    masterOwner: { type: 'ARTIST' },
    expectedUpdatedAt,
  }
  const save = () => saveRights({ id, input })

  it('patches the rights of this release and confirms its newer version', async () => {
    const patch = respond('PATCH', 200, release)
    await expect(save()).resolves.toEqual(release)
    expect(patch).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/rights',
      requestFor(input),
    )
  })

  it('does not confirm a version that did not advance', async () => {
    respond('PATCH', 200, staleRelease)
    await expect(save()).rejects.toThrow('release.error.rightsUnconfirmed')
  })

  it('explains rights the API rejected', async () => {
    respond('PATCH', 400, undefined, { message: 'Bad' })
    await expect(save()).rejects.toThrow('release.error.rightsInvalid')
  })
})

describe('saveSplits', () => {
  const input: ApiSchemas['ReplaceReleaseSplitsDto'] = {
    rightType: 'RECORDING',
    shares: [{ contributorId, shareBasisPoints: 10_000 }],
    expectedUpdatedAt,
  }
  const saved = { release, rightType: 'RECORDING', shares: input.shares }
  const save = () => saveSplits({ id, input })
  const UNCONFIRMED = 'release.error.splitsUnconfirmed'

  it('puts the shares of this release', async () => {
    const put = respond('PUT', 200, saved)
    await expect(save()).resolves.toEqual(saved)
    expect(put).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/splits',
      requestFor(input),
    )
  })

  it('does not confirm splits saved for another right', async () => {
    respond('PUT', 200, { ...saved, rightType: 'COMPOSITION' })
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm a different number of shares', async () => {
    respond('PUT', 200, { ...saved, shares: [] })
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm a response of another shape', async () => {
    respond('PUT', 200, release)
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })

  it('explains splits the API rejected', async () => {
    respond('PUT', 400, undefined, { message: 'Bad' })
    await expect(save()).rejects.toThrow('release.error.splitsInvalid')
  })
})

describe('saveTrackIsrc', () => {
  const input: ApiSchemas['UpdateReleaseTrackDto'] = {
    isrc: 'USRC17607839',
    expectedUpdatedAt,
  }
  const track = { id: trackId, isrc: 'USRC17607839' }
  const save = () => saveTrackIsrc({ id, trackId, input })
  const UNCONFIRMED = 'release.error.isrcUnconfirmed'

  it('patches the track of this release and returns the saved code', async () => {
    const patch = respond('PATCH', 200, { release, track })
    await expect(save()).resolves.toEqual({ release, track })
    expect(patch).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/tracks/{trackId}',
      requestFor(input, { id, trackId }),
    )
  })

  it('accepts a cleared code', async () => {
    const cleared = { id: trackId, isrc: null }
    respond('PATCH', 200, { release, track: cleared })
    await expect(save()).resolves.toMatchObject({ track: cleared })
  })

  it('does not confirm another track', async () => {
    respond('PATCH', 200, { release, track: { ...track, id: otherTrackId } })
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm a version that did not advance', async () => {
    respond('PATCH', 200, { release: staleRelease, track })
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm another release', async () => {
    respond('PATCH', 200, { release: foreignRelease, track })
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })

  it('does not confirm a response without the track', async () => {
    respond('PATCH', 200, release)
    await expect(save()).rejects.toThrow(UNCONFIRMED)
  })

  it('explains a code the API rejected', async () => {
    respond('PATCH', 400, undefined, { message: 'Bad' })
    await expect(save()).rejects.toThrow('release.error.isrcInvalid')
  })
})
