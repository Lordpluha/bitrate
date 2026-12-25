import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_SQL } from '@modules/tracks/orm'
import { Prisma } from '@prisma/client'
import type { Candidate } from '../candidate'
import type { Seed } from './taste-seeds'

type Row = { trackId: string; artistId: string; explicit: boolean; score: number; seedId: string }

/**
 * Neighbours of the seed tracks from `TrackSimilarity`, scored by similarity times the seed's
 * weight. A track near several seeds keeps its best seed, which becomes the reason.
 */
export async function loadSimilarCandidates(
  prisma: PrismaService,
  seeds: readonly Seed[],
  limit: number,
): Promise<Candidate[]> {
  if (seeds.length === 0) return []
  const ids = seeds.map(({ trackId }) => trackId)
  const weights = seeds.map(({ weight }) => weight)
  const rows = await prisma.$queryRaw<Row[]>(Prisma.sql`
    WITH seed AS (
      SELECT * FROM unnest(${ids}::uuid[], ${weights}::float8[]) AS s("trackId", weight)
    ),
    scored AS (
      SELECT ts."similarTrackId" AS "trackId", ts."trackId" AS "seedId",
        (ts.score * s.weight)::float8 AS score,
        ROW_NUMBER() OVER (PARTITION BY ts."similarTrackId" ORDER BY ts.score * s.weight DESC) AS rank
      FROM seed s
      JOIN "TrackSimilarity" ts ON ts."trackId" = s."trackId"
      WHERE ts."similarTrackId" <> ALL(${ids}::uuid[])
    )
    SELECT sc."trackId", t."artistId", t.explicit, sc.score, sc."seedId"
    FROM scored sc
    JOIN "Track" t ON t.id = sc."trackId"
    WHERE sc.rank = 1 AND ${PUBLIC_TRACK_SQL}
    ORDER BY sc.score DESC, sc."trackId"
    LIMIT ${limit}
  `)
  return rows.map(({ seedId, ...row }) => ({
    ...row,
    source: 'SIMILAR',
    reason: { kind: 'SIMILAR_TO_TRACK', trackId: seedId },
  }))
}
