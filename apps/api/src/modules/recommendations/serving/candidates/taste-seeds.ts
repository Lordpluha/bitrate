import type { PrismaService } from '@infra/prisma/prisma.service'
import { Prisma } from '@prisma/client'
import { EXCLUDED_PLAY_SQL } from '../../similarity/excluded-play.sql'
import { SIMILARITY_PARAMS } from '../../similarity/similarity-params'
import { SERVING_PARAMS } from '../serving-params'

/** A track a listener's recommendations start from, weighted by how much they play it. */
export type Seed = { trackId: string; weight: number }

/**
 * The listener's strongest recent tracks: plays past the early-skip point (or to the end), by
 * taste weight, leaving out what they excluded from their taste.
 */
export const loadTasteSeeds = (prisma: PrismaService, userId: string) =>
  prisma.$queryRaw<Seed[]>(Prisma.sql`
    SELECT e."trackId", SUM(e."tasteWeight")::float8 AS weight
    FROM "PlaybackEvent" e
    WHERE e."userId" = ${userId}::uuid
      AND e."startedAt" >= now() - make_interval(days => ${SERVING_PARAMS.seedWindowDays})
      AND (e."endReason" = 'COMPLETED' OR e."listenedMs" >= ${SIMILARITY_PARAMS.earlySkipMs})
      AND e."tasteWeight" > 0
      AND NOT ${EXCLUDED_PLAY_SQL}
    GROUP BY e."trackId"
    ORDER BY weight DESC, e."trackId"
    LIMIT ${SERVING_PARAMS.seedTracks}
  `)
