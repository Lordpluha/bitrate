import { PrismaService } from '@infra/prisma/prisma.service'
import { Injectable } from '@nestjs/common'
import { computeTrackSimilarity } from './co-listening-similarity'
import { loadListeningAffinities } from './listening-affinity'

/** Rows written per insert, to stay well inside Postgres's bind-parameter limit. */
const INSERT_BATCH = 5_000
/** A full rebuild may take a while on a large catalogue; it still runs as one swap. */
const REBUILD_TIMEOUT_MS = 10 * 60 * 1000

/** Owns `TrackSimilarity`: rebuilds it from listening. */
@Injectable()
export class TrackSimilarityService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Recomputes every track's neighbours and replaces the table in one transaction, so readers
   * see either the previous night's result or the new one, never a half-written table.
   * Returns the number of stored rows.
   */
  async rebuild(now = new Date()): Promise<number> {
    const affinities = await loadListeningAffinities(this.prisma)
    const rows = computeTrackSimilarity(affinities).map((row) => ({ ...row, computedAt: now }))
    await this.prisma.$transaction(
      async (tx) => {
        await tx.trackSimilarity.deleteMany({})
        for (let start = 0; start < rows.length; start += INSERT_BATCH) {
          await tx.trackSimilarity.createMany({ data: rows.slice(start, start + INSERT_BATCH) })
        }
      },
      { timeout: REBUILD_TIMEOUT_MS },
    )
    return rows.length
  }
}
