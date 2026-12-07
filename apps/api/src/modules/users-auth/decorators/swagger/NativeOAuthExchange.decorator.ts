import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBody,
  ApiConsumes,
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger'

import { NativeOAuthExchangeDto } from '../../dtos'
import { TwoFactorRequiredEntity } from '../../entities'

/** Swagger for redeeming a native app's one-time social sign-in code. */
export function NativeOAuthExchangeSwagger() {
  return applyDecorators(
    ApiExtraModels(TwoFactorRequiredEntity),
    ApiOperation({
      summary: 'Finish a native app social sign-in',
      description:
        'A desktop or mobile app starts Google or Facebook sign-in with `client=native` and an S256 `codeChallenge`; the API returns it to `bitrate://auth/callback?code=…`. The app posts that code with its PKCE verifier here and gets the same result as a password login: session cookies, or `{ requires2fa: true }` with the pending-2FA cookie.',
    }),
    ApiConsumes('application/json'),
    ApiBody({ type: NativeOAuthExchangeDto }),
    ApiResponse({
      status: HttpStatus.OK,
      description:
        'Signed in: session cookies set, no body. With 2FA on: `{ requires2fa: true }` and the pending-2FA cookie instead.',
      content: {
        'application/json': { schema: { $ref: getSchemaPath(TwoFactorRequiredEntity) } },
      },
    }),
    ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Malformed code or verifier' }),
    ApiResponse({
      status: HttpStatus.UNAUTHORIZED,
      description: 'Unknown, used or expired code, or a verifier that does not match it',
    }),
  )
}
