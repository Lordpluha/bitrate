import { Controller, Get, Query, VERSION_NEUTRAL } from '@nestjs/common'
import { ApiExcludeController } from '@nestjs/swagger'
import { ZodValidationPipe } from 'nestjs-zod'
import type { z } from 'zod'
import { listKnowledgeGapsSchema } from './support-inbox.schemas.js'
import { SupportKnowledgeGapsService } from './support-knowledge-gaps.service.js'

/** Questions the assistant could not answer; internal like `SupportInboxController`. */
@ApiExcludeController()
@Controller({ path: 'internal/support/knowledge-gaps', version: VERSION_NEUTRAL })
export class SupportKnowledgeGapsController {
  constructor(private readonly gaps: SupportKnowledgeGapsService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(listKnowledgeGapsSchema))
    query: z.infer<typeof listKnowledgeGapsSchema>,
  ) {
    return this.gaps.list(query)
  }
}
