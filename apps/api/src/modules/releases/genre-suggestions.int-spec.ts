import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals'
import type { INestApplication } from '@nestjs/common'
import { prismaMock } from '@test/mocks'
import request from 'supertest'
import {
  createReleasesTestApp,
  draft,
  ownerId,
  resetReleaseMocks,
  trackDraftId,
} from './__tests__/releases-test-app'
import { RELEASE_ERRORS } from './errors'

const genre = (n: number, slug: string, name: string) => ({
  id: `0199aee0-0000-7000-8000-00000000000${n}`,
  slug,
  name,
})
const house = genre(1, 'house', 'House')
const techno = genre(2, 'techno', 'Techno')
const ambient = genre(3, 'ambient', 'Ambient')
const dubstep = genre(4, 'dubstep', 'Dubstep')
const trap = genre(5, 'trap', 'Trap')
const url = `/api/v1/artists/me/releases/${draft.id}/tracks/${trackDraftId}/genre-suggestions`
const counted = (...ids: string[]) => ids.map((genreId) => ({ genreId, _count: { genreId: 1 } }))
let app: INestApplication

const get = (path = url) => request(app.getHttpServer()).get(path).set('x-test-artist', ownerId)

/** `groupBy` is overloaded, so jest-mock-extended can't attach jest matchers to it directly. */
type GroupByMock = {
  mockResolvedValue: (value: unknown[]) => GroupByMock
  mockResolvedValueOnce: (value: unknown[]) => GroupByMock
}
const groupBy = (method: unknown) => method as GroupByMock

/** The recording, then release siblings, other drafts and credited tracks, in query order. */
function given(recording: object | null, sibling: string[], drafts: string[], tracks: string[]) {
  prismaMock.artistTrackDraft.findFirst.mockResolvedValue(recording as never)
  prismaMock.genre.findMany.mockResolvedValue([ambient, dubstep, house, techno, trap] as never)
  groupBy(prismaMock.artistTrackDraftGenre.groupBy)
    .mockResolvedValueOnce(counted(...sibling))
    .mockResolvedValueOnce(counted(...drafts))
  groupBy(prismaMock.trackGenre.groupBy).mockResolvedValue(counted(...tracks))
}

describe('Recording genre suggestions (HTTP)', () => {
  beforeAll(async () => {
    app = await createReleasesTestApp()
  })

  afterAll(async () => {
    await app?.close()
  })

  beforeEach(() => resetReleaseMocks())

  it('ranks file tags, then the release, then the artist history, at most three', async () => {
    given(
      { embeddedGenres: ['Future House'], detectedGenres: [], genres: [] },
      [techno.id],
      [],
      [ambient.id, trap.id],
    )
    const response = await get().expect(200)
    expect(response.headers['cache-control']).toBe('private, no-store')
    expect(response.body).toEqual([
      { genre: house, source: 'FILE_TAG' },
      { genre: techno, source: 'RELEASE' },
      { genre: ambient, source: 'ARTIST_HISTORY' },
    ])
  })

  it('leaves out genres the recording already has and lists each genre once', async () => {
    const recording = {
      embeddedGenres: ['House', 'Dubstep'],
      detectedGenres: [],
      genres: [{ genreId: house.id }],
    }
    given(recording, [dubstep.id], [dubstep.id, trap.id], [trap.id])
    const response = await get().expect(200)
    expect(response.body).toEqual([
      { genre: dubstep, source: 'FILE_TAG' },
      { genre: trap, source: 'ARTIST_HISTORY' },
    ])
  })

  it('suggests nothing for a first recording without tags or history', async () => {
    given({ embeddedGenres: [], detectedGenres: [], genres: [] }, [], [], [])
    await get().expect(200).expect([])
  })

  it('only reads recordings of the signed-in artist on a live release', async () => {
    given(null, [], [], [])
    const response = await get().expect(404)
    expect(response.body.message).toBe(RELEASE_ERRORS.RECORDING_NOT_FOUND)
    expect(prismaMock.artistTrackDraft.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: trackDraftId,
          releaseId: draft.id,
          ownerArtistId: ownerId,
          deletedAt: null,
          release: { deletedAt: null },
        },
      }),
    )
    expect(prismaMock.genre.findMany).not.toHaveBeenCalled()
  })

  it('rejects a malformed recording ID', async () => {
    await get(`/api/v1/artists/me/releases/${draft.id}/tracks/nope/genre-suggestions`).expect(400)
  })

  it('requires an artist session', async () => {
    await request(app.getHttpServer()).get(url).expect(401)
  })
})
