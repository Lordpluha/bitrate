import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Throttle, ThrottlerGuard } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import { ZodValidationPipe } from 'nestjs-zod'
import { OptionalUserGuard, OptionalUserId } from '../auth/optional-user.guard.js'
import { resolveRequestLocale } from '../i18n/resolve-request-locale.js'
import type { SupportAccess } from './can-access-conversation.js'
import {
  CreateSupportConversationSwagger,
  GetSupportConversationSwagger,
  SendSupportMessageSwagger,
} from './decorators/index.js'
import {
  CreateSupportConversationDto,
  CreateSupportConversationSchema,
} from './dtos/create-support-conversation.dto.js'
import { SendSupportMessageDto, SendSupportMessageSchema } from './dtos/send-support-message.dto.js'
import { SUPPORT_TOKEN_HEADER } from './guest-token.js'
import { SupportChatService } from './support-chat.service.js'
import { SupportConversationsService } from './support-conversations.service.js'
import { SUPPORT_CREATE_THROTTLE, SUPPORT_MESSAGE_THROTTLE } from './support-limits.js'

/** The support assistant's web channel (ADR-0074): guests and signed-in listeners. */
@ApiTags('Support')
@UseGuards(ThrottlerGuard, OptionalUserGuard)
@Controller({ path: 'support/conversations', version: '1' })
export class SupportConversationsController {
  constructor(
    private readonly conversations: SupportConversationsService,
    private readonly chat: SupportChatService,
  ) {}

  @CreateSupportConversationSwagger()
  @Post()
  @Throttle(SUPPORT_CREATE_THROTTLE)
  create(
    @OptionalUserId() userId: string | undefined,
    @Body(new ZodValidationPipe(CreateSupportConversationSchema)) dto: CreateSupportConversationDto,
    @Req() req: Request,
  ) {
    return this.conversations.create({
      audience: dto.audience,
      locale: dto.locale ?? resolveRequestLocale(req),
      ...(userId ? { userId } : {}),
    })
  }

  @GetSupportConversationSwagger()
  @Get(':id')
  view(
    @Param('id', ParseUUIDPipe) id: string,
    @OptionalUserId() userId: string | undefined,
    @Headers(SUPPORT_TOKEN_HEADER) token: string | undefined,
  ) {
    return this.conversations.view(id, accessOf(userId, token))
  }

  @SendSupportMessageSwagger()
  @Post(':id/messages')
  @Throttle(SUPPORT_MESSAGE_THROTTLE)
  async send(
    @Param('id', ParseUUIDPipe) id: string,
    @OptionalUserId() userId: string | undefined,
    @Headers(SUPPORT_TOKEN_HEADER) token: string | undefined,
    @Body(new ZodValidationPipe(SendSupportMessageSchema)) dto: SendSupportMessageDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    await this.chat.stream(id, accessOf(userId, token), dto.text, req, res)
  }
}

function accessOf(userId: string | undefined, token: string | undefined): SupportAccess {
  return { ...(userId ? { userId } : {}), ...(token ? { token } : {}) }
}
