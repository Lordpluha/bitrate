import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_SQL } from '@modules/tracks/orm'
import { Prisma } from '@prisma/client'
import type { Candidate, CandidateRow } from '../candidate'
import { SERVING_PARAMS } from '../serving-params'

/**
 * Tracks for everyone, the fallback when personal sources are thin: fresh releases (published in
 * the last days) or the most popular tracks overall.
 */
export async function loadCatalogueCandidates(
  prisma: PrismaService,
  kind: 'FRESH' | 'POPULAR',
  limit: number,
): Promise<Candidate[]> {
  const fresh =
    kind === 'FRESH'
      ? Prisma.sql`AND t."publishedAt" >= now() - make_interval(days => ${SERVING_PARAMS.freshWindowDays})`
      : Prisma.empty
  const rows = await prisma.$queryRaw<CandidateRow[]>(Prisma.sql`
    SELECT t.id AS "trackId", t."artistId", t.explicit, (t.popularity + 1)::float8 AS score
    FROM "Track" t
    WHERE ${PUBLIC_TRACK_SQL} ${fresh}
    ORDER BY t.popularity DESC, t."playCount" DESC, t.id
    LIMIT ${limit}
  `)
  return rows.map((row) => ({
    ...row,
    source: kind,
    reason: kind === 'FRESH' ? { kind: 'NEW_RELEASE' } : { kind: 'POPULAR' },
  }))
}
