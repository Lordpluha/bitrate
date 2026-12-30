import {
  NOTIFICATION_EVENTS,
  type NotificationEvent,
  notificationEventSchemas as schemas,
} from '@bitrate/notification-contracts'
import { Controller, StandardSchemaValidationPipe, UseInterceptors, UsePipes } from '@nestjs/common'
import { EventPattern, Payload, RpcException } from '@nestjs/microservices'
import { RmqAckInterceptor } from '../messaging/rmq-ack.interceptor.js'
import { PrismaService } from '../prisma/prisma.service.js'

/** Deletes the conversations of an account the API has deleted for good (ADR-0085). */
@Controller()
@UsePipes(
  new StandardSchemaValidationPipe({ exceptionFactory: (issues) => new RpcException([...issues]) }),
)
@UseInterceptors(RmqAckInterceptor)
export class UserPurgeController {
  constructor(private readonly prisma: PrismaService) {}

  @EventPattern(NOTIFICATION_EVENTS.USER_PURGED)
  async onUserPurged(
    @Payload({ schema: schemas['user.purged'] }) { userId }: NotificationEvent<'user.purged'>,
  ) {
    await this.prisma.supportConversation.deleteMany({ where: { userId } })
  }
}
