import { Controller, StandardSchemaValidationPipe, UseInterceptors, UsePipes } from '@nestjs/common'
import { EventPattern, Payload, RpcException } from '@nestjs/microservices'
import { RmqAckInterceptor } from '../messaging/rmq-ack.interceptor.js'
import { SupportTelegramService } from './support-telegram.service.js'
import {
  TELEGRAM_MESSAGES,
  type TelegramSend,
  type TelegramUpdate,
  telegramSendSchema,
  telegramUpdateSchema,
} from './telegram-messages.js'
import { TelegramSender } from './telegram-sender.service.js'

/** Runs Telegram turns and sends replies, one message at a time. */
@Controller()
@UsePipes(
  new StandardSchemaValidationPipe({ exceptionFactory: (issues) => new RpcException([...issues]) }),
)
@UseInterceptors(RmqAckInterceptor)
export class SupportTelegramConsumer {
  constructor(
    private readonly telegram: SupportTelegramService,
    private readonly sender: TelegramSender,
  ) {}

  @EventPattern(TELEGRAM_MESSAGES.UPDATE)
  async onUpdate(@Payload({ schema: telegramUpdateSchema }) update: TelegramUpdate) {
    await this.telegram.handleUpdate(update)
  }

  @EventPattern(TELEGRAM_MESSAGES.SEND)
  async onSend(@Payload({ schema: telegramSendSchema }) message: TelegramSend) {
    await this.sender.send(message)
  }
}
