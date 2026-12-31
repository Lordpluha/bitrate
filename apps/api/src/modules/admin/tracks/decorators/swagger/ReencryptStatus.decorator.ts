import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiExtraModels, ApiOperation, ApiResponse, getSchemaPath } from '@nestjs/swagger'
import { ReencryptionStatusEntity } from '../../entities'

/** Swagger for `GET /admin/tracks/reencrypt`. */
export function ReencryptStatusSwagger() {
  return applyDecorators(
    ApiExtraModels(ReencryptionStatusEntity),
    ApiOperation({ summary: 'Count published tracks still without encryption' }),
    ApiResponse({
      status: HttpStatus.OK,
      schema: { $ref: getSchemaPath(ReencryptionStatusEntity) },
    }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Requires tracks:reprocess' }),
  )
}
