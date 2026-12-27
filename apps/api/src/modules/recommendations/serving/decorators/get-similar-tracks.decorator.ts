import { applyDecorators } from '@nestjs/common'
import { ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger'
import { RecommendedTrackEntity } from '../entities/recommended-track.entity'

export function GetSimilarTracksSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Tracks like this one',
      description:
        'Tracks the same listeners play, closest first, at most two per artist. Popular tracks fill the list while the track has few neighbours. A signed-in listener never gets tracks or artists they marked "Not interested", nor explicit tracks when turned off.',
    }),
    ApiParam({ name: 'trackId', format: 'uuid' }),
    ApiQuery({ name: 'limit', required: false, description: '1–50, default 20' }),
    ApiResponse({ status: 200, type: RecommendedTrackEntity, isArray: true }),
    ApiResponse({ status: 404, description: 'No published track with this id' }),
  )
}
