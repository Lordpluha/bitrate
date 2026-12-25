import type { PrismaService } from '@infra/prisma/prisma.service'
import type { RecommendationReason } from './candidate'

/** A reason with the display name of what it points at, so clients need no second lookup. */
export type LabelledReason = RecommendationReason & { label?: string }

const unique = (ids: string[]) => [...new Set(ids)]

/**
 * Adds `label` to reasons that point at something: the track title (`SIMILAR_TO_TRACK`), the
 * artist's username (`FOLLOWED_ARTIST`) or the genre name (`PICKED_GENRE`). A reason whose
 * target is gone keeps no label.
 */
export async function labelReasons(
  prisma: PrismaService,
  reasons: readonly RecommendationReason[],
): Promise<LabelledReason[]> {
  const trackIds = unique(
    reasons.flatMap((r) => (r.kind === 'SIMILAR_TO_TRACK' ? [r.trackId] : [])),
  )
  const artistIds = unique(
    reasons.flatMap((r) => (r.kind === 'FOLLOWED_ARTIST' ? [r.artistId] : [])),
  )
  const genreIds = unique(reasons.flatMap((r) => (r.kind === 'PICKED_GENRE' ? [r.genreId] : [])))
  const [tracks, artists, genres] = await Promise.all([
    trackIds.length
      ? prisma.track.findMany({
          where: { id: { in: trackIds } },
          select: { id: true, title: true },
        })
      : Promise.resolve<Array<{ id: string; title: string }>>([]),
    artistIds.length
      ? prisma.artist.findMany({
          where: { id: { in: artistIds } },
          select: { id: true, username: true },
        })
      : Promise.resolve<Array<{ id: string; username: string }>>([]),
    genreIds.length
      ? prisma.genre.findMany({ where: { id: { in: genreIds } }, select: { id: true, name: true } })
      : Promise.resolve<Array<{ id: string; name: string }>>([]),
  ])
  const titles = new Map(tracks.map(({ id, title }) => [id, title]))
  const usernames = new Map(artists.map(({ id, username }) => [id, username]))
  const names = new Map(genres.map(({ id, name }) => [id, name]))
  return reasons.map((reason) => {
    const label =
      reason.kind === 'SIMILAR_TO_TRACK'
        ? titles.get(reason.trackId)
        : reason.kind === 'FOLLOWED_ARTIST'
          ? usernames.get(reason.artistId)
          : reason.kind === 'PICKED_GENRE'
            ? names.get(reason.genreId)
            : undefined
    return label === undefined ? reason : { ...reason, label }
  })
}
