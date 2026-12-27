import { ApiProperty } from '@nestjs/swagger'

/** Returned when recommendation events are reported. */
export class RecommendationEventsRecordedEntity {
  /** Events stored: 0 during a private session; events for unknown tracks are dropped. */
  @ApiProperty()
  recorded: number
}
