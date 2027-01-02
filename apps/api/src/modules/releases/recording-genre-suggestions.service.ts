import { matchGenreTags } from '@common/genres'
import { PrismaService } from '@infra/prisma/prisma.service'
import { Injectable, NotFoundException } from '@nestjs/common'
import { MAX_RECORDING_GENRES } from './dtos/update-release-track.dto'
import { RELEASE_ERRORS } from './errors'
import { rankGenreSuggestions } from './genre-suggestion-ranking'
import { GENRE_OPTION_SELECT } from './orm'

/** How many of the artist's most-used genres are considered for a recording. */
const HISTORY_GENRES = 5

/** A genre count from `groupBy`, most used first and then by ID so ties are stable. */
const BY_USE = [{ _count: { genreId: 'desc' } }, { genreId: 'asc' }] as const

/**
 * Suggests genres for a recording on an owned draft. Nothing is chosen for the artist: the
 * suggestions are read-only hints the workspace shows next to the genre picker.
 */
@Injectable()
export class RecordingGenreSuggestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async suggest(ownerArtistId: string, releaseId: string, trackId: string) {
    const recording = await this.prisma.artistTrackDraft.findFirst({
      where: {
        id: trackId,
        releaseId,
        ownerArtistId,
        deletedAt: null,
        release: { deletedAt: null },
      },
      select: { embeddedGenres: true, detectedGenres: true, genres: { select: { genreId: true } } },
    })
    if (!recording) throw new NotFoundException(RELEASE_ERRORS.RECORDING_NOT_FOUND)

    const [catalogue, onRelease, history] = await Promise.all([
      this.prisma.genre.findMany({ select: GENRE_OPTION_SELECT, orderBy: { name: 'asc' } }),
      this.releaseGenreIds(ownerArtistId, releaseId, trackId),
      this.historyGenreIds(ownerArtistId, releaseId),
    ])
    const byId = new Map(catalogue.map((genre) => [genre.id, genre]))
    const known = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? [])

    return rankGenreSuggestions(
      [
        { source: 'FILE_TAG', genres: matchGenreTags(recording.embeddedGenres, catalogue) },
        { source: 'AUDIO_ANALYSIS', genres: matchGenreTags(recording.detectedGenres, catalogue) },
        { source: 'RELEASE', genres: known(onRelease) },
        { source: 'ARTIST_HISTORY', genres: known(history) },
      ],
      new Set(recording.genres.map(({ genreId }) => genreId)),
      MAX_RECORDING_GENRES,
    )
  }

  /** Genres chosen for the release's other live recordings, most used first. */
  private async releaseGenreIds(ownerArtistId: string, releaseId: string, trackId: string) {
    const rows = await this.prisma.artistTrackDraftGenre.groupBy({
      by: ['genreId'],
      where: { draft: { releaseId, ownerArtistId, deletedAt: null, id: { not: trackId } } },
      _count: { genreId: true },
      orderBy: [...BY_USE],
    })
    return rows.map(({ genreId }) => genreId)
  }

  /**
   * The artist's most-used genres outside this release: recordings on their other drafts and
   * releases, plus live catalogue tracks that credit them as primary or featured artist.
   */
  private async historyGenreIds(ownerArtistId: string, releaseId: string) {
    const [drafts, tracks] = await Promise.all([
      this.prisma.artistTrackDraftGenre.groupBy({
        by: ['genreId'],
        where: { draft: { ownerArtistId, deletedAt: null, releaseId: { not: releaseId } } },
        _count: { genreId: true },
        orderBy: [...BY_USE],
        take: HISTORY_GENRES,
      }),
      this.prisma.trackGenre.groupBy({
        by: ['genreId'],
        where: {
          track: {
            deletedAt: null,
            OR: [{ artistId: ownerArtistId }, { artists: { some: { artistId: ownerArtistId } } }],
          },
        },
        _count: { genreId: true },
        orderBy: [...BY_USE],
        take: HISTORY_GENRES,
      }),
    ])
    const uses = new Map<string, number>()
    for (const { genreId, _count } of [...drafts, ...tracks]) {
      uses.set(genreId, (uses.get(genreId) ?? 0) + _count.genreId)
    }
    return [...uses.entries()]
      .sort(([idA, a], [idB, b]) => b - a || idA.localeCompare(idB))
      .slice(0, HISTORY_GENRES)
      .map(([genreId]) => genreId)
  }
}
