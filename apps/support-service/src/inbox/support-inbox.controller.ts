import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  VERSION_NEUTRAL,
} from '@nestjs/common'
import { ApiExcludeController } from '@nestjs/swagger'
import { ZodValidationPipe } from 'nestjs-zod'
import type { z } from 'zod'
import { OperatorId } from './operator-id.decorator.js'
import { listConversationsSchema, operatorIdSchema, replySchema } from './support-inbox.schemas.js'
import { SupportInboxService } from './support-inbox.service.js'

/**
 * The operators' inbox, for the operator API only: it has checked the operator and their
 * permissions, and nobody else reaches the internal port (ADR-0092).
 */
@ApiExcludeController()
@Controller({ path: 'internal/support/conversations', version: VERSION_NEUTRAL })
export class SupportInboxController {
  private readonly logger = new Logger(SupportInboxController.name)

  constructor(private readonly inbox: SupportInboxService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(listConversationsSchema))
    query: z.infer<typeof listConversationsSchema>,
  ) {
    return this.inbox.list(query)
  }

  @Get(':id')
  view(@Param('id', ParseUUIDPipe) id: string) {
    return this.inbox.view(id)
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/messages')
  async reply(
    @Param('id', ParseUUIDPipe) id: string,
    @OperatorId(new ZodValidationPipe(operatorIdSchema)) operatorId: string,
    @Body(new ZodValidationPipe(replySchema)) { text }: z.infer<typeof replySchema>,
  ) {
    const conversation = await this.inbox.reply(id, text)
    this.logger.log(`Operator ${operatorId} replied to conversation ${id}`)
    return conversation
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/resolve')
  async resolve(
    @Param('id', ParseUUIDPipe) id: string,
    @OperatorId(new ZodValidationPipe(operatorIdSchema)) operatorId: string,
  ) {
    const conversation = await this.inbox.resolve(id)
    this.logger.log(`Operator ${operatorId} resolved conversation ${id}`)
    return conversation
  }
}
