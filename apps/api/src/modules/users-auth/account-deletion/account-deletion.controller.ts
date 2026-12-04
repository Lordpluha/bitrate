import { setPendingTwoFactorCookie } from '@common/auth-cookies'
import { AUTH_ROUTE_THROTTLE } from '@common/config'
import { TokenService } from '@modules/tokens/token.service'
import type { UserEntity } from '@modules/users'
import { Body, Controller, HttpCode, Post, Res } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { Response } from 'express'
import { ZodValidationPipe } from 'nestjs-zod'
import { AccountDeleteSwagger, AccountRestoreSwagger, CurrentUser } from '../decorators'
import { LoginSchema, UserLoginDto } from '../dtos'
import { UserAuthService } from '../user-auth.service'
import { UserAuth } from '../users-auth.guard'
import { AccountDeletionService } from './account-deletion.service'
import { DeleteAccountDto, DeleteAccountSchema } from './delete-account.dto'

/** A listener deleting their own account, and changing their mind. */
@ApiTags('Users Auth')
@Throttle(AUTH_ROUTE_THROTTLE)
@Controller({ path: 'auth/account', version: '1' })
export class AccountDeletionController {
  constructor(
    private readonly deletion: AccountDeletionService,
    private readonly auth: UserAuthService,
    private readonly tokens: TokenService,
  ) {}

  @AccountDeleteSwagger()
  @UserAuth()
  @HttpCode(204)
  @Post('delete')
  async remove(
    @CurrentUser() user: UserEntity,
    @Body(new ZodValidationPipe(DeleteAccountSchema)) dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.deletion.request(user.id, dto)
    this.tokens.clearAuthCookies(res, 'user')
  }

  /** Signs in and cancels the deletion in one step; answers exactly like `auth/login`. */
  @AccountRestoreSwagger()
  @Post('restore')
  async restore(
    @Body(new ZodValidationPipe(LoginSchema)) dto: UserLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.loginUser(dto.email, dto.password, true)
    if ('requires2fa' in result) {
      setPendingTwoFactorCookie(res, result.pendingToken)
      return { requires2fa: true }
    }
    this.tokens.setAuthCookies(res, 'user', result.access_token, result.refresh_token)
  }
}
