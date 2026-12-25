import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger'
import { GenreSuggestionEntity } from '../entities/genre-suggestion.entity'

export function RecordingGenreSuggestionsSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Suggest genres for a recording on an owned release',
      description:
        'Up to three catalogue genres the recording does not have yet, strongest evidence first: the genre tag in the uploaded file, then genres of the other recordings on the release, then the genres the artist uses most. Nothing is applied; the artist picks.',
    }),
    ApiParam({ name: 'id', format: 'uuid' }),
    ApiParam({ name: 'trackId', format: 'uuid' }),
    ApiResponse({ status: HttpStatus.OK, type: [GenreSuggestionEntity] }),
    ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description: 'Malformed release or recording ID',
    }),
    ApiResponse({
      status: HttpStatus.NOT_FOUND,
      description: 'Release or recording unavailable to this artist',
    }),
  )
}
