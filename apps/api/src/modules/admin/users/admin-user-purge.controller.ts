import {
  AuditContext,
  type AuditContextValue,
  TakeDownReasonDto,
  TakeDownReasonSchema,
} from '@modules/admin/shared'
import type { AuthenticatedStaff } from '@modules/admin-auth'
import { AdminAuth, CurrentStaff, RequirePermission } from '@modules/admin-auth'
import { Body, Controller, Delete, HttpCode, Param, ParseUUIDPipe } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ZodValidationPipe } from 'nestjs-zod'
import { AdminUserPurgeService } from './admin-user-purge.service'
import { PurgeUserSwagger } from './decorators'

/** Permanent deletion, apart from the reversible take-down in `AdminUsersController`. */
@ApiTags('Admin Users')
@AdminAuth()
@Controller({ path: 'admin/users', version: '1' })
export class AdminUserPurgeController {
  constructor(private readonly accounts: AdminUserPurgeService) {}

  @RequirePermission('users:purge')
  @PurgeUserSwagger()
  @HttpCode(204)
  @Delete(':id/permanent')
  purge(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff: AuthenticatedStaff,
    @Body(new ZodValidationPipe(TakeDownReasonSchema.optional())) body: TakeDownReasonDto = {},
    @AuditContext() auditContext: AuditContextValue = {},
  ) {
    return this.accounts.purge(id, { staffId: staff.id, reason: body.reason, ...auditContext })
  }
}
