import { readUserSettings } from '@common/user-settings'
import type { PrismaService } from '@infra/prisma/prisma.service'
import type { NotInterestedService } from '../taste/not-interested.service'
import { EMPTY_FILTER, type ServingFilter } from './filter-candidates'
import { SERVING_PARAMS } from './serving-params'

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * What this listener must not be offered: "Not interested", explicit tracks when turned off,
 * the given tracks (a seed) and, with `hideRecent`, tracks they played in the last days.
 */
export async function loadServingFilter(
  prisma: PrismaService,
  notInterested: NotInterestedService,
  userId: string | undefined,
  { hideRecent, exclude = [] }: { hideRecent: boolean; exclude?: readonly string[] },
): Promise<ServingFilter> {
  if (!userId) return { ...EMPTY_FILTER, excludedTrackIds: new Set(exclude) }
  const since = new Date(Date.now() - SERVING_PARAMS.recentlyPlayedDays * MS_PER_DAY)
  const [settings, hidden, recent] = await Promise.all([
    readUserSettings(prisma, userId),
    notInterested.hiddenIds(userId),
    hideRecent
      ? prisma.playbackEvent.findMany({
          where: { userId, startedAt: { gte: since } },
          distinct: ['trackId'],
          select: { trackId: true },
        })
      : Promise.resolve([]),
  ])
  return {
    excludedTrackIds: new Set([
      ...exclude,
      ...hidden.trackIds,
      ...recent.map(({ trackId }) => trackId),
    ]),
    excludedArtistIds: new Set(hidden.artistIds),
    hideExplicit: !settings.explicitContent,
  }
}
