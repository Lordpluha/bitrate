import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { ReencryptTracksDto } from '../../dtos/reencrypt-tracks.dto'

/** Swagger for `POST /admin/tracks/reencrypt`. */
export function ReencryptTracksSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Queue re-encryption of tracks published before encryption',
      description:
        'Queues up to `limit` READY, live tracks without a content key, oldest first. Each job ' +
        'keeps the track published, writes a generation of its own and swaps it in (ADR-0077, ' +
        '#744). Tracks already converting or without their master are skipped. Call again ' +
        'until `remaining` reaches 0.',
    }),
    ApiBody({ type: ReencryptTracksDto, required: false }),
    ApiResponse({
      status: HttpStatus.OK,
      schema: {
        type: 'object',
        required: ['queued', 'skipped', 'remaining'],
        properties: {
          queued: { type: 'integer', description: 'Jobs queued by this call' },
          skipped: { type: 'integer', description: 'Candidates converting or missing a master' },
          remaining: { type: 'integer', description: 'Unencrypted published tracks left' },
        },
      },
    }),
    ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'limit outside 1–100' }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Requires tracks:reprocess' }),
    ApiResponse({
      status: HttpStatus.CONFLICT,
      description: 'PLAYBACK_KEY_ENCRYPTION_KEY is not set: jobs would publish clear files',
    }),
  )
}
