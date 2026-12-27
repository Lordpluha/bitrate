import { CacheModule } from '@infra/cache/cache.module'
import { PrismaModule } from '@infra/prisma/prisma.module'
import { ArtistsModule } from '@modules/artists/artists.module'
import { TokensModule } from '@modules/tokens/tokens.module'
import { UsersAuthModule } from '@modules/users-auth/users-auth.module'
import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { RecommendationEventsController } from './feedback/recommendation-events.controller'
import { RecommendationEventsService } from './feedback/recommendation-events.service'
import { TastePickerController } from './picker/taste-picker.controller'
import { TastePickerService } from './picker/taste-picker.service'
import { PlaybackEventsController } from './playback-events/playback-events.controller'
import { PlaybackEventsService } from './playback-events/playback-events.service'
import {
  PLAYBACK_EVENTS_RETENTION_QUEUE,
  PlaybackEventsRetentionConsumer,
} from './playback-events/playback-events-retention.consumer'
import { CoListeningEngine } from './serving/co-listening-engine.service'
import { RecommendationsController } from './serving/recommendations.controller'
import { SimilarArtistsService } from './serving/similar-artists.service'
import { TrackRecommendationsService } from './serving/track-recommendations.service'
import {
  TRACK_SIMILARITY_QUEUE,
  TrackSimilarityConsumer,
} from './similarity/track-similarity.consumer'
import { TrackSimilarityService } from './similarity/track-similarity.service'
import { NotInterestedController } from './taste/not-interested.controller'
import { NotInterestedService } from './taste/not-interested.service'
import { TasteExclusionsController } from './taste/taste-exclusions.controller'
import { TasteExclusionsService } from './taste/taste-exclusions.service'

/**
 * The recommendation system (docs/specs/recommendations.md, ADR-0080). Stage 1: the signals —
 * finished plays, "Not interested" and taste exclusions — and their retention. Stage 2:
 * co-listening similarity, rebuilt nightly, and the recommendations served from it.
 */
@Module({
  imports: [
    PrismaModule,
    CacheModule,
    ArtistsModule,
    UsersAuthModule,
    TokensModule,
    BullModule.registerQueue({ name: PLAYBACK_EVENTS_RETENTION_QUEUE }),
    BullModule.registerQueue({ name: TRACK_SIMILARITY_QUEUE }),
  ],
  controllers: [
    PlaybackEventsController,
    NotInterestedController,
    TasteExclusionsController,
    RecommendationsController,
    RecommendationEventsController,
    TastePickerController,
  ],
  providers: [
    PlaybackEventsService,
    PlaybackEventsRetentionConsumer,
    NotInterestedService,
    TasteExclusionsService,
    TrackSimilarityService,
    TrackSimilarityConsumer,
    TrackRecommendationsService,
    SimilarArtistsService,
    CoListeningEngine,
    RecommendationEventsService,
    TastePickerService,
  ],
  exports: [NotInterestedService, PlaybackEventsService, CoListeningEngine],
})
export class RecommendationsModule {}
