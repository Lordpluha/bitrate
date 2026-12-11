import { HistoryTrackArtistEntity } from '@modules/history/entities/history-track.entity'
import { ApiProperty } from '@nestjs/swagger'
import { RecommendationReasonEntity } from './recommendation-reason.entity'

/** A recommended track with the reason it was picked. */
export class RecommendedTrackEntity {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty()
  title: string

  @ApiProperty({ nullable: true })
  cover: string | null

  /** Seconds. */
  @ApiProperty({ nullable: true })
  duration: number | null

  @ApiProperty()
  explicit: boolean

  @ApiProperty({ format: 'uuid' })
  artistId: string

  @ApiProperty({ type: HistoryTrackArtistEntity })
  artist: HistoryTrackArtistEntity

  @ApiProperty({ type: RecommendationReasonEntity })
  reason: RecommendationReasonEntity

  /** A deliberately less certain pick, so the listener's taste does not narrow over time. */
  @ApiProperty()
  exploration: boolean
}
