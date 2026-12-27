import { Prisma } from '@prisma/client'

/**
 * True for a playback event `e` the listener left out of their taste ("Don't use for my taste"):
 * the track itself, or a play started from an excluded playlist or album.
 */
export const EXCLUDED_PLAY_SQL = Prisma.sql`EXISTS (
  SELECT 1 FROM "TasteExclusion" x
  WHERE x."userId" = e."userId" AND (
    (x."entityType" = 'TRACK' AND x."entityId" = e."trackId")
    OR (x."entityType" = 'PLAYLIST' AND e."source" = 'PLAYLIST' AND x."entityId" = e."sourceId")
    OR (x."entityType" = 'ALBUM' AND e."source" = 'ALBUM' AND x."entityId" = e."sourceId")
  )
)`
