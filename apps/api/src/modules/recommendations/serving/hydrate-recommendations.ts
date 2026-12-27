import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import type { RankedCandidate } from './candidate'
import { labelReasons } from './reason-labels'

/**
 * Loads the ranked tracks with their artist and genres, in ranking order, each with its reason
 * (labelled with the name it points at). A track whose artist was deleted meanwhile is dropped.
 */
export async function hydrateRecommendations(
  prisma: PrismaService,
  ranked: readonly RankedCandidate[],
) {
  const [tracks, reasons] = await Promise.all([
    prisma.track.findMany({
      where: {
        id: { in: ranked.map(({ trackId }) => trackId) },
        ...PUBLIC_TRACK_WHERE,
        artist: { deletedAt: null },
      },
      include: {
        artist: { select: { id: true, username: true, avatar: true } },
        genres: { include: { genre: true } },
      },
    }),
    labelReasons(
      prisma,
      ranked.map(({ reason }) => reason),
    ),
  ])
  const byId = new Map(tracks.map((track) => [track.id, track]))
  return ranked.flatMap(({ trackId, exploration }, index) => {
    const track = byId.get(trackId)
    const reason = reasons[index]
    return track && reason ? [{ ...track, reason, exploration }] : []
  })
}

export type RecommendedTrack = Awaited<ReturnType<typeof hydrateRecommendations>>[number]
