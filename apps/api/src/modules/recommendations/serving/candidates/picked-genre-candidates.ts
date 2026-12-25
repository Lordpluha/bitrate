import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_SQL } from '@modules/tracks/orm'
import { Prisma } from '@prisma/client'
import type { Candidate, CandidateRow } from '../candidate'

/** Popular tracks in the genres the listener picked in the taste picker (cold start). */
export async function loadPickedGenreCandidates(
  prisma: PrismaService,
  userId: string,
  limit: number,
): Promise<Candidate[]> {
  const rows = await prisma.$queryRaw<Array<CandidateRow & { genreId: string }>>(Prisma.sql`
    SELECT DISTINCT ON (t.popularity, t.id)
      t.id AS "trackId", t."artistId", t.explicit, (t.popularity + 1)::float8 AS score, tg."genreId"
    FROM "TasteGenre" pick
    JOIN "TrackGenre" tg ON tg."genreId" = pick."genreId"
    JOIN "Track" t ON t.id = tg."trackId"
    WHERE pick."userId" = ${userId}::uuid AND ${PUBLIC_TRACK_SQL}
    ORDER BY t.popularity DESC, t.id
    LIMIT ${limit}
  `)
  return rows.map(({ genreId, ...row }) => ({
    ...row,
    source: 'PICKED_GENRE',
    reason: { kind: 'PICKED_GENRE', genreId },
  }))
}
