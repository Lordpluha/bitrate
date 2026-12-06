import type { AppConfig } from '@common/config'
import { Injectable } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { SimilarArtistsService } from './similar-artists.service'
import type { TrackRecommendationsService } from './track-recommendations.service'

/**
 * The switch between the stage-1 genre feed and co-listening recommendations
 * (`RECOMMENDATIONS_ENGINE`). Discovery asks it whether to use co-listening and, if so, for the
 * personal tracks and related artists.
 */
@Injectable()
export class CoListeningEngine {
  readonly enabled: boolean

  constructor(
    config: ConfigService<AppConfig>,
    private readonly tracks: TrackRecommendationsService,
    private readonly artists: SimilarArtistsService,
  ) {
    this.enabled = config.get('RECOMMENDATIONS_ENGINE', { infer: true }) === 'co-listening'
  }

  personalTracks(userId: string, limit: number) {
    return this.tracks.forListener(userId, limit)
  }

  closestArtistIds(artistId: string, limit: number) {
    return this.artists.closestArtistIds(artistId, limit)
  }
}
