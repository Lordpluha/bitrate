import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

/** Why a track is recommended. Which optional field is set depends on `kind`. */
export class RecommendationReasonEntity {
  @ApiProperty({
    enum: ['SIMILAR_TO_TRACK', 'FOLLOWED_ARTIST', 'FRIENDS_LISTENING', 'NEW_RELEASE', 'POPULAR'],
  })
  kind: 'SIMILAR_TO_TRACK' | 'FOLLOWED_ARTIST' | 'FRIENDS_LISTENING' | 'NEW_RELEASE' | 'POPULAR'

  /** `SIMILAR_TO_TRACK`: the listener's track this one is like. */
  @ApiPropertyOptional({ format: 'uuid' })
  trackId?: string

  /** `FOLLOWED_ARTIST`: the followed artist who released it. */
  @ApiPropertyOptional({ format: 'uuid' })
  artistId?: string

  /** `FRIENDS_LISTENING`: how many friends played it lately. */
  @ApiPropertyOptional()
  friends?: number
}
