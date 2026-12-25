import { applyDecorators } from '@nestjs/common'
import { ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger'
import { RecommendedTrackEntity } from '../entities/recommended-track.entity'

export function GetRadioSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Radio started from a track',
      description:
        "A batch for a station: the track's neighbours first, then the listener's own taste, with about 15% exploration picks. Each call returns a new batch; the client asks again, seeded with the last track, when the queue runs low.",
    }),
    ApiParam({ name: 'trackId', format: 'uuid' }),
    ApiQuery({ name: 'limit', required: false, description: '1–100, default 50' }),
    ApiResponse({ status: 200, type: RecommendedTrackEntity, isArray: true }),
    ApiResponse({ status: 404, description: 'No published track with this id' }),
  )
}
