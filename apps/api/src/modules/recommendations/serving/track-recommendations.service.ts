import { NS, TTL } from '@infra/cache/cache.constants'
import { CacheService } from '@infra/cache/cache.service'
import { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import { Injectable, NotFoundException } from '@nestjs/common'
import { RECOMMENDATION_ERRORS } from '../errors'
import { NotInterestedService } from '../taste/not-interested.service'
import type { Candidate } from './candidate'
import { loadCatalogueCandidates } from './candidates/catalogue-candidates'
import { loadFollowedArtistCandidates } from './candidates/followed-artist-candidates'
import { loadFriendsCandidates } from './candidates/friends-candidates'
import { loadPickedGenreCandidates } from './candidates/picked-genre-candidates'
import { loadSimilarCandidates } from './candidates/similar-candidates'
import { loadTasteSeeds } from './candidates/taste-seeds'
import { filterCandidates, type ServingFilter } from './filter-candidates'
import { hydrateRecommendations, type RecommendedTrack } from './hydrate-recommendations'
import { loadServingFilter } from './load-serving-filter'
import { mergeCandidates } from './merge-candidates'
import { rankCandidates } from './rank-candidates'
import { personalListKey } from './recommendation-cache-keys'
import { SERVING_PARAMS } from './serving-params'

/** Weight of the listener's own taste next to the seed when a radio is personalised. */
const RADIO_TASTE_WEIGHT = 0.3

/**
 * Co-listening recommendations (docs/specs/recommendations.md, stage 2): candidates from
 * similar tracks, followed artists, friends, fresh and popular tracks; filtered, merged, ranked
 * with an artist cap, variety and exploration; every track carries its reason.
 */
@Injectable()
export class TrackRecommendationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly notInterested: NotInterestedService,
  ) {}

  /** The listener's personal list. Cached briefly so a page reload keeps the same order. */
  forListener(userId: string, limit: number): Promise<RecommendedTrack[]> {
    return this.cache.wrap(
      NS.RECOMMENDATIONS,
      personalListKey(userId, limit),
      TTL.MEDIUM,
      async () => {
        const n = SERVING_PARAMS.perSourceLimit
        const seeds = await loadTasteSeeds(this.prisma, userId)
        const [similar, followed, picked, friends, fresh, popular, filter] = await Promise.all([
          loadSimilarCandidates(this.prisma, seeds, n),
          loadFollowedArtistCandidates(this.prisma, userId, n),
          loadPickedGenreCandidates(this.prisma, userId, n),
          loadFriendsCandidates(this.prisma, userId, n),
          loadCatalogueCandidates(this.prisma, 'FRESH', n),
          loadCatalogueCandidates(this.prisma, 'POPULAR', n),
          loadServingFilter(this.prisma, this.notInterested, userId, {
            hideRecent: true,
            exclude: seeds.map(({ trackId }) => trackId),
          }),
        ])
        return this.serve(
          [...similar, ...followed, ...picked, ...friends, ...fresh, ...popular],
          filter,
          {
            limit,
            explore: true,
          },
        )
      },
    )
  }

  /** Tracks like this one; popular tracks fill the list while it has few neighbours. */
  async similarTo(trackId: string, userId: string | undefined, limit: number) {
    await this.requireTrack(trackId)
    const [similar, popular, filter] = await Promise.all([
      loadSimilarCandidates(this.prisma, [{ trackId, weight: 1 }], limit * 2),
      loadCatalogueCandidates(this.prisma, 'POPULAR', limit * 2),
      loadServingFilter(this.prisma, this.notInterested, userId, {
        hideRecent: false,
        exclude: [trackId],
      }),
    ])
    const fill = similar.length >= limit ? [] : popular
    return this.serve([...similar, ...fill], filter, { limit, explore: false })
  }

  /**
   * A station started from a track: its neighbours first, then the listener's own taste, with
   * fresh and popular tracks for variety. Each call returns a new batch.
   */
  async radio(trackId: string, userId: string | undefined, limit: number) {
    await this.requireTrack(trackId)
    const taste = userId ? await loadTasteSeeds(this.prisma, userId) : []
    const strongest = Math.max(0, ...taste.map(({ weight }) => weight))
    const seeds = [
      { trackId, weight: 1 },
      ...taste
        .filter((seed) => seed.trackId !== trackId)
        .map(({ trackId: id, weight }) => ({
          trackId: id,
          weight: (weight / strongest) * RADIO_TASTE_WEIGHT,
        })),
    ]
    const n = SERVING_PARAMS.perSourceLimit
    const [similar, fresh, popular, filter] = await Promise.all([
      loadSimilarCandidates(this.prisma, seeds, n),
      loadCatalogueCandidates(this.prisma, 'FRESH', n),
      loadCatalogueCandidates(this.prisma, 'POPULAR', n),
      loadServingFilter(this.prisma, this.notInterested, userId, {
        hideRecent: false,
        exclude: [trackId],
      }),
    ])
    return this.serve([...similar, ...fresh, ...popular], filter, { limit, explore: true })
  }

  private serve(
    candidates: Candidate[],
    filter: ServingFilter,
    { limit, explore }: { limit: number; explore: boolean },
  ) {
    const ranked = rankCandidates(mergeCandidates(filterCandidates(candidates, filter)), {
      limit,
      maxPerArtist: SERVING_PARAMS.maxPerArtist,
      explorationShare: explore ? SERVING_PARAMS.explorationShare : 0,
      diversity: SERVING_PARAMS.diversity,
      random: Math.random,
    })
    return hydrateRecommendations(this.prisma, ranked)
  }

  private async requireTrack(id: string) {
    const track = await this.prisma.track.findFirst({
      where: { id, ...PUBLIC_TRACK_WHERE },
      select: { id: true },
    })
    if (!track) throw new NotFoundException(RECOMMENDATION_ERRORS.TRACK_NOT_FOUND)
  }
}
