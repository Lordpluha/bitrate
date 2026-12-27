import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_SQL } from '@modules/tracks/orm'
import { Prisma } from '@prisma/client'
import type { Candidate, CandidateRow } from '../candidate'
import { SERVING_PARAMS } from '../serving-params'

/**
 * Tracks by artists the listener follows (including those picked in the taste picker), by
 * popularity, with recent releases boosted.
 */
export async function loadFollowedArtistCandidates(
  prisma: PrismaService,
  userId: string,
  limit: number,
): Promise<Candidate[]> {
  const { followedReleaseWindowDays: days, followedReleaseBoost: boost } = SERVING_PARAMS
  const rows = await prisma.$queryRaw<CandidateRow[]>(Prisma.sql`
    SELECT t.id AS "trackId", t."artistId", t.explicit,
      ((t.popularity + 1) * CASE
        WHEN t."publishedAt" >= now() - make_interval(days => ${days}) THEN ${boost} ELSE 1
      END)::float8 AS score
    FROM "UserFollowedArtist" f
    JOIN "Track" t ON t."artistId" = f."artistId"
    WHERE f."userId" = ${userId}::uuid AND ${PUBLIC_TRACK_SQL}
    ORDER BY score DESC, t."publishedAt" DESC, t.id
    LIMIT ${limit}
  `)
  return rows.map((row) => ({
    ...row,
    source: 'FOLLOWED_ARTIST',
    reason: { kind: 'FOLLOWED_ARTIST', artistId: row.artistId },
  }))
}
