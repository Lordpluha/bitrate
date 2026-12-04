import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { DeleteAccountDto } from '../../account-deletion/delete-account.dto'

export function AccountDeleteSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Delete my account',
      description:
        'Signs the account out everywhere and deletes it for good within 30 days. Until then, ' +
        '`POST /auth/account/restore` cancels the deletion.',
    }),
    ApiBody({ type: DeleteAccountDto }),
    ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Deletion scheduled' }),
    ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Not confirmed' }),
  )
}
