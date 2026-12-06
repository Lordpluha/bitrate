import type { PrismaService } from '@infra/prisma/prisma.service'
import { Prisma } from '@prisma/client'
import { SIMILARITY_PARAMS } from './similarity-params'

/** How much one listener likes one track, from their plays of it. Always above zero. */
export type ListeningAffinity = {
  userId: string
  trackId: string
  affinity: number
}

/**
 * Every listener's affinity for the tracks they play, read from playback events. A play counts by
 * its taste weight once listened past the early-skip point (or to the end); an earlier skip counts
 * against the track. Plays the listener left out of their taste ("Don't use for my taste") do not
 * count. Repeated plays add up with diminishing returns (log), and each listener contributes only
 * their strongest tracks.
 */
export const loadListeningAffinities = (
  prisma: PrismaService,
  { earlySkipMs, maxTracksPerListener } = SIMILARITY_PARAMS,
) =>
  prisma.$queryRaw<ListeningAffinity[]>(Prisma.sql`
    WITH plays AS (
      SELECT e."userId", e."trackId",
        SUM(CASE
          WHEN e."endReason" = 'SKIPPED' AND e."listenedMs" < ${earlySkipMs} THEN -e."tasteWeight"
          WHEN e."endReason" = 'COMPLETED' OR e."listenedMs" >= ${earlySkipMs} THEN e."tasteWeight"
          ELSE 0
        END) AS weight
      FROM "PlaybackEvent" e
      WHERE NOT EXISTS (
        SELECT 1 FROM "TasteExclusion" x
        WHERE x."userId" = e."userId" AND (
          (x."entityType" = 'TRACK' AND x."entityId" = e."trackId")
          OR (x."entityType" = 'PLAYLIST' AND e."source" = 'PLAYLIST' AND x."entityId" = e."sourceId")
          OR (x."entityType" = 'ALBUM' AND e."source" = 'ALBUM' AND x."entityId" = e."sourceId")
        )
      )
      GROUP BY e."userId", e."trackId"
    ),
    ranked AS (
      SELECT "userId", "trackId", LN(1 + weight)::float8 AS affinity,
        ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY weight DESC, "trackId") AS rank
      FROM plays
      WHERE weight > 0
    )
    SELECT "userId", "trackId", affinity FROM ranked WHERE rank <= ${maxTracksPerListener}
  `)
