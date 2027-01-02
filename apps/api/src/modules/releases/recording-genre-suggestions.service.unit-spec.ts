import { beforeEach, describe, expect, it, type jest } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { RELEASE_ERRORS } from './errors'
import { GENRE_OPTION_SELECT } from './orm'
import { RecordingGenreSuggestionsService } from './recording-genre-suggestions.service'

const OWNER = 'owner-1'
const RELEASE = 'release-1'
const TRACK = 'recording-1'
const BY_USE = [{ _count: { genreId: 'desc' } }, { genreId: 'asc' }]
const genre = (id: string) => ({ id, slug: id, name: id })
const CATALOGUE = ['ambient', 'dubstep', 'house', 'pop', 'techno', 'trap'].map(genre)

/** `groupBy` is overloaded, so jest-mock-extended cannot type its mock helpers. */
const groupBy = (method: unknown) => method as jest.Mock<(args: unknown) => Promise<unknown[]>>
const uses = (counts: Record<string, number>) =>
  Object.entries(counts).map(([genreId, count]) => ({ genreId, _count: { genreId: count } }))

type Counts = Record<string, number>
type Evidence = { tags?: string[]; heard?: string[]; chosen?: string[] } & Partial<
  Record<'release' | 'drafts' | 'tracks', Counts>
>

/** The recording and the genre counts, in query order: this release, other drafts, tracks. */
function given({
  tags = [],
  heard = [],
  chosen = [],
  release = {},
  drafts = {},
  tracks = {},
}: Evidence) {
  prismaMock.artistTrackDraft.findFirst.mockResolvedValue({
    embeddedGenres: tags,
    detectedGenres: heard,
    genres: chosen.map((genreId) => ({ genreId })),
  } as never)
  prismaMock.genre.findMany.mockResolvedValue(CATALOGUE as never)
  groupBy(prismaMock.artistTrackDraftGenre.groupBy)
    .mockResolvedValueOnce(uses(release))
    .mockResolvedValueOnce(uses(drafts))
  groupBy(prismaMock.trackGenre.groupBy).mockResolvedValue(uses(tracks))
}

describe('RecordingGenreSuggestionsService.suggest', () => {
  let service: RecordingGenreSuggestionsService
  const suggest = async () =>
    (await service.suggest(OWNER, RELEASE, TRACK)).map(({ genre, source }) => [genre.id, source])

  beforeEach(() => {
    resetPrismaMock()
    service = new RecordingGenreSuggestionsService(prismaMock)
  })

  it('names the source of each genre, strongest evidence first', async () => {
    given({ tags: ['Future House'], release: { techno: 1 }, drafts: { trap: 1 } })
    await expect(suggest()).resolves.toEqual([
      ['house', 'FILE_TAG'],
      ['techno', 'RELEASE'],
      ['trap', 'ARTIST_HISTORY'],
    ])
  })

  it('offers what the model heard after the file tags, in catalogue genres', async () => {
    given({ tags: ['House'], heard: ['House', 'Techno', 'Polka'], release: { pop: 1 } })
    await expect(suggest()).resolves.toEqual([
      ['house', 'FILE_TAG'],
      ['techno', 'AUDIO_ANALYSIS'],
      ['pop', 'RELEASE'],
    ])
  })

  it('leaves out chosen genres and genres the catalogue no longer has', async () => {
    given({ tags: ['House'], chosen: ['house'], release: { deleted: 4, pop: 1 } })
    await expect(suggest()).resolves.toEqual([['pop', 'RELEASE']])
  })

  it('adds up drafts and credited tracks when ranking the artist history', async () => {
    given({ drafts: { trap: 3, house: 2 }, tracks: { house: 2, ambient: 1 } })
    await expect(suggest()).resolves.toEqual([
      ['house', 'ARTIST_HISTORY'],
      ['trap', 'ARTIST_HISTORY'],
      ['ambient', 'ARTIST_HISTORY'],
    ])
  })

  it('breaks ties in the history by genre ID', async () => {
    given({ drafts: { techno: 1, pop: 1 }, tracks: { dubstep: 1 } })
    await expect(suggest()).resolves.toEqual([
      ['dubstep', 'ARTIST_HISTORY'],
      ['pop', 'ARTIST_HISTORY'],
      ['techno', 'ARTIST_HISTORY'],
    ])
  })

  it('considers only the five most-used history genres', async () => {
    given({
      chosen: ['ambient', 'dubstep', 'house', 'pop', 'techno'],
      drafts: { ambient: 9, dubstep: 8, house: 7 },
      tracks: { pop: 6, techno: 5, trap: 1 },
    })
    await expect(suggest()).resolves.toEqual([])
  })

  it('reads the recording and the catalogue with the owner scope', async () => {
    given({})
    await suggest()
    expect(prismaMock.artistTrackDraft.findFirst).toHaveBeenCalledWith({
      where: {
        id: TRACK,
        releaseId: RELEASE,
        ownerArtistId: OWNER,
        deletedAt: null,
        release: { deletedAt: null },
      },
      select: { embeddedGenres: true, detectedGenres: true, genres: { select: { genreId: true } } },
    })
    expect(prismaMock.genre.findMany).toHaveBeenCalledWith({
      select: GENRE_OPTION_SELECT,
      orderBy: { name: 'asc' },
    })
  })

  it('counts only live recordings, apart from this one', async () => {
    given({})
    await suggest()
    const drafts = groupBy(prismaMock.artistTrackDraftGenre.groupBy)
    expect(drafts).toHaveBeenNthCalledWith(1, {
      by: ['genreId'],
      where: {
        draft: {
          releaseId: RELEASE,
          ownerArtistId: OWNER,
          deletedAt: null,
          id: { not: TRACK },
        },
      },
      _count: { genreId: true },
      orderBy: BY_USE,
    })
    expect(drafts).toHaveBeenNthCalledWith(2, {
      by: ['genreId'],
      where: {
        draft: { ownerArtistId: OWNER, deletedAt: null, releaseId: { not: RELEASE } },
      },
      _count: { genreId: true },
      orderBy: BY_USE,
      take: 5,
    })
    expect(groupBy(prismaMock.trackGenre.groupBy)).toHaveBeenCalledWith({
      by: ['genreId'],
      where: {
        track: {
          deletedAt: null,
          OR: [{ artistId: OWNER }, { artists: { some: { artistId: OWNER } } }],
        },
      },
      _count: { genreId: true },
      orderBy: BY_USE,
      take: 5,
    })
  })

  it('reports a recording that is missing or not the artist’s', async () => {
    prismaMock.artistTrackDraft.findFirst.mockResolvedValue(null)
    await expect(suggest()).rejects.toThrow(
      new NotFoundException(RELEASE_ERRORS.RECORDING_NOT_FOUND),
    )
    expect(prismaMock.genre.findMany).not.toHaveBeenCalled()
  })
})
