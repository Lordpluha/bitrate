import { AdminAuth, RequirePermission } from '@modules/admin-auth'
import { SupportKnowledgeGapsService } from '@modules/support'
import { Controller, Get, Query } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ZodValidationPipe } from 'nestjs-zod'
import { ListSupportKnowledgeGapsSwagger } from './decorators'
import { type ListSupportKnowledgeGapsQueryDto, ListSupportKnowledgeGapsQuerySchema } from './dtos'

/** Questions the support assistant could not answer from the help articles. */
@ApiTags('Admin Support')
@AdminAuth()
@Controller({ path: 'admin/support/knowledge-gaps', version: '1' })
export class AdminSupportKnowledgeGapsController {
  constructor(private readonly gaps: SupportKnowledgeGapsService) {}

  @RequirePermission('support:read')
  @ListSupportKnowledgeGapsSwagger()
  @Get('')
  list(
    @Query(new ZodValidationPipe(ListSupportKnowledgeGapsQuerySchema))
    query: ListSupportKnowledgeGapsQueryDto,
  ) {
    return this.gaps.list(query)
  }
}
