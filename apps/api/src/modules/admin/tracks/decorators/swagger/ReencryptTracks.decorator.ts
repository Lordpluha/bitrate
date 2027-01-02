import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiBody, ApiExtraModels, ApiOperation, ApiResponse, getSchemaPath } from '@nestjs/swagger'
import { ReencryptTracksDto } from '../../dtos/reencrypt-tracks.dto'
import { ReencryptionBatchEntity } from '../../entities'

/** Swagger for `POST /admin/tracks/reencrypt`. */
export function ReencryptTracksSwagger() {
  return applyDecorators(
    ApiExtraModels(ReencryptionBatchEntity),
    ApiOperation({
      summary: 'Queue re-encryption of tracks published before encryption',
      description:
        'Queues up to `limit` READY, live tracks without a content key, oldest first. Each job ' +
        'keeps the track published, writes a generation of its own and swaps it in (ADR-0077, ' +
        '#744). Tracks already converting or without a readable master are skipped and do not count towards `limit`. Call again ' +
        'until `remaining` reaches 0.',
    }),
    ApiBody({ type: ReencryptTracksDto, required: false }),
    ApiResponse({
      status: HttpStatus.OK,
      schema: { $ref: getSchemaPath(ReencryptionBatchEntity) },
    }),
    ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'limit outside 1–100' }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Requires tracks:reprocess' }),
    ApiResponse({
      status: HttpStatus.CONFLICT,
      description: 'PLAYBACK_KEY_ENCRYPTION_KEY is not set: jobs would publish clear files',
    }),
  )
}
