import { TakeDownReasonDto } from '@modules/admin/shared'
import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiBody, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger'

export function PurgeUserSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Permanently delete a user and their data',
      description: 'Cannot be undone. Works on active and on deactivated users.',
    }),
    ApiParam({ name: 'id', type: 'string', format: 'uuid' }),
    ApiBody({ type: TakeDownReasonDto, required: false }),
    ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Deleted' }),
    ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'User not found' }),
    ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Requires `users:purge`' }),
  )
}
