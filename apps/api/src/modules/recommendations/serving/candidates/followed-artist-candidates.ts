import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_SQL } from '@modules/tracks/orm'
import { Prisma } from '@prisma/client'
import type { Candidate, CandidateRow } from '../candidate'
import { SERVING_PARAMS } from '../serving-params'

/** Recent releases by artists the listener follows; the newer, the higher. */
export async function loadFollowedArtistCandidates(
  prisma: PrismaService,
  userId: string,
  limit: number,
): Promise<Candidate[]> {
  const days = SERVING_PARAMS.followedReleaseWindowDays
  const rows = await prisma.$queryRaw<CandidateRow[]>(Prisma.sql`
    SELECT t.id AS "trackId", t."artistId", t.explicit,
      GREATEST(1 - EXTRACT(EPOCH FROM now() - t."publishedAt") / (${days} * 86400.0), 0)::float8 AS score
    FROM "UserFollowedArtist" f
    JOIN "Track" t ON t."artistId" = f."artistId"
    WHERE f."userId" = ${userId}::uuid
      AND t."publishedAt" >= now() - make_interval(days => ${days})
      AND ${PUBLIC_TRACK_SQL}
    ORDER BY t."publishedAt" DESC, t.id
    LIMIT ${limit}
  `)
  return rows.map((row) => ({
    ...row,
    source: 'FOLLOWED_ARTIST',
    reason: { kind: 'FOLLOWED_ARTIST', artistId: row.artistId },
  }))
}
