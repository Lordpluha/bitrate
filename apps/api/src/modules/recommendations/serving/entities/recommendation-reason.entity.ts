import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

/** Why a track is recommended. Which optional field is set depends on `kind`. */
export class RecommendationReasonEntity {
  @ApiProperty({
    enum: [
      'SIMILAR_TO_TRACK',
      'FOLLOWED_ARTIST',
      'PICKED_GENRE',
      'FRIENDS_LISTENING',
      'NEW_RELEASE',
      'POPULAR',
    ],
  })
  kind:
    | 'SIMILAR_TO_TRACK'
    | 'FOLLOWED_ARTIST'
    | 'PICKED_GENRE'
    | 'FRIENDS_LISTENING'
    | 'NEW_RELEASE'
    | 'POPULAR'

  /** `SIMILAR_TO_TRACK`: the listener's track this one is like. */
  @ApiPropertyOptional({ format: 'uuid' })
  trackId?: string

  /** `FOLLOWED_ARTIST`: the followed artist who released it. */
  @ApiPropertyOptional({ format: 'uuid' })
  artistId?: string

  /** `PICKED_GENRE`: the genre picked in the taste picker. */
  @ApiPropertyOptional({ format: 'uuid' })
  genreId?: string

  /** The name `trackId`, `artistId` or `genreId` points at, for "Why this?". */
  @ApiPropertyOptional()
  label?: string

  /** `FRIENDS_LISTENING`: how many friends played it lately. */
  @ApiPropertyOptional()
  friends?: number
}
