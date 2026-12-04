import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiBody, ApiOperation, ApiResponse, getSchemaPath } from '@nestjs/swagger'
import { UserLoginDto } from '../../dtos'
import { TwoFactorRequiredEntity } from '../../entities'

export function AccountRestoreSwagger() {
  return applyDecorators(
    ApiOperation({ summary: 'Cancel my account deletion and sign in' }),
    ApiBody({ type: UserLoginDto }),
    ApiResponse({
      status: HttpStatus.CREATED,
      description: 'Restored; the rest is the same as a login',
      schema: { $ref: getSchemaPath(TwoFactorRequiredEntity) },
    }),
    ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid credentials' }),
  )
}
