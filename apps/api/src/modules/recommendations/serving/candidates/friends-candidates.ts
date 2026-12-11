import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_SQL } from '@modules/tracks/orm'
import { Prisma } from '@prisma/client'
import { SIMILARITY_PARAMS } from '../../similarity/similarity-params'
import type { Candidate, CandidateRow } from '../candidate'
import { SERVING_PARAMS } from '../serving-params'

/**
 * Tracks the listener's friends played lately, by how many friends played them. Friends who
 * hide their listening activity are left out; private-session plays are never recorded.
 */
export async function loadFriendsCandidates(
  prisma: PrismaService,
  userId: string,
  limit: number,
): Promise<Candidate[]> {
  const rows = await prisma.$queryRaw<CandidateRow[]>(Prisma.sql`
    WITH friend AS (
      SELECT CASE WHEN f."userAId" = ${userId}::uuid THEN f."userBId" ELSE f."userAId" END AS id
      FROM "Friendship" f
      WHERE f."userAId" = ${userId}::uuid OR f."userBId" = ${userId}::uuid
    )
    SELECT e."trackId", t."artistId", t.explicit, COUNT(DISTINCT e."userId")::float8 AS score
    FROM friend fr
    LEFT JOIN "UserSettings" us ON us."userId" = fr.id
    JOIN "PlaybackEvent" e ON e."userId" = fr.id
    JOIN "Track" t ON t.id = e."trackId"
    WHERE COALESCE(us."showListeningActivity", true)
      AND e."startedAt" >= now() - make_interval(days => ${SERVING_PARAMS.friendsWindowDays})
      AND (e."endReason" = 'COMPLETED' OR e."listenedMs" >= ${SIMILARITY_PARAMS.earlySkipMs})
      AND ${PUBLIC_TRACK_SQL}
    GROUP BY e."trackId", t."artistId", t.explicit
    ORDER BY score DESC, MAX(e."startedAt") DESC
    LIMIT ${limit}
  `)
  return rows.map((row) => ({
    ...row,
    source: 'FRIENDS',
    reason: { kind: 'FRIENDS_LISTENING', friends: row.score },
  }))
}
