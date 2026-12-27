import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBody,
  ApiExtraModels,
  ApiOperation,
  ApiParam,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger'
import { UpdateArtistPromotionDto } from '../../dtos'
import { AdminArtistEntity } from '../../entities'

/** Turns AI promotion on or off for one artist. */
export function UpdateArtistPromotionSwagger() {
  return applyDecorators(
    ApiExtraModels(AdminArtistEntity),
    ApiOperation({
      summary: 'Turn AI promotion on or off for an artist',
      description:
        'Takes effect on the artist’s next request. The deployment must also have ' +
        'PROMOTION_AI_ENABLED on for the artist to see it.',
    }),
    ApiParam({ name: 'id', type: 'string', format: 'uuid' }),
    ApiBody({ type: UpdateArtistPromotionDto }),
    ApiResponse({ status: HttpStatus.OK, schema: { $ref: getSchemaPath(AdminArtistEntity) } }),
    ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Artist not found' }),
    ApiResponse({ status: HttpStatus.CONFLICT, description: 'The artist is deactivated' }),
  )
}
