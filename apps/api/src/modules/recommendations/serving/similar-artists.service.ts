import { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_SQL } from '@modules/tracks/orm'
import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'

/**
 * Artists whose listeners overlap, derived when read from their tracks' co-listening
 * neighbours: the more and closer neighbours two artists' tracks share, the more similar.
 */
@Injectable()
export class SimilarArtistsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Ids of the closest artists, closest first; empty while the artist has no neighbours. */
  async closestArtistIds(artistId: string, limit: number): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT t."artistId" AS id
      FROM "Track" own
      JOIN "TrackSimilarity" ts ON ts."trackId" = own.id
      JOIN "Track" t ON t.id = ts."similarTrackId"
      JOIN "Artist" a ON a.id = t."artistId"
      WHERE own."artistId" = ${artistId}::uuid
        AND t."artistId" <> ${artistId}::uuid
        AND a."deletedAt" IS NULL
        AND ${PUBLIC_TRACK_SQL}
      GROUP BY t."artistId"
      ORDER BY SUM(ts.score) DESC, t."artistId"
      LIMIT ${limit}
    `)
    return rows.map(({ id }) => id)
  }
}
