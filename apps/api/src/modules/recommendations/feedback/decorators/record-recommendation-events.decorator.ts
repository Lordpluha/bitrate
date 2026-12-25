import { applyDecorators } from '@nestjs/common'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { RecordRecommendationEventsDto } from '../dtos/record-recommendation-events.dto'
import { RecommendationEventsRecordedEntity } from '../entities/recommendation-events-recorded.entity'

export function RecordRecommendationEventsSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Report impressions of and actions on recommended tracks',
      description:
        'A batch of up to 100 events. Feeds the click-through and save rates per surface. ' +
        'Nothing is stored during a private session; events for tracks not in the catalogue are dropped.',
    }),
    ApiBody({ type: RecordRecommendationEventsDto }),
    ApiResponse({ status: 200, type: RecommendationEventsRecordedEntity }),
    ApiResponse({ status: 400, description: 'Invalid batch' }),
  )
}
