import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import type { RankedCandidate } from './candidate'

/**
 * Loads the ranked tracks with their artist and genres, in ranking order, each with its reason.
 * A track whose artist was deleted meanwhile is dropped.
 */
export async function hydrateRecommendations(
  prisma: PrismaService,
  ranked: readonly RankedCandidate[],
) {
  const tracks = await prisma.track.findMany({
    where: {
      id: { in: ranked.map(({ trackId }) => trackId) },
      ...PUBLIC_TRACK_WHERE,
      artist: { deletedAt: null },
    },
    include: {
      artist: { select: { id: true, username: true, avatar: true } },
      genres: { include: { genre: true } },
    },
  })
  const byId = new Map(tracks.map((track) => [track.id, track]))
  return ranked.flatMap(({ trackId, reason, exploration }) => {
    const track = byId.get(trackId)
    return track ? [{ ...track, reason, exploration }] : []
  })
}

export type RecommendedTrack = Awaited<ReturnType<typeof hydrateRecommendations>>[number]
