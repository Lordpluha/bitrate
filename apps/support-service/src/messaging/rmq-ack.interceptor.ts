import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common'
import { type RmqContext, RpcException } from '@nestjs/microservices'
import * as Sentry from '@sentry/nestjs'
import { catchError, EMPTY, tap } from 'rxjs'
import { MetricsService } from '../metrics/metrics.service.js'

/**
 * Settles every message (ADR-0086): acknowledged once handled, retried by the queue after a
 * failure, and sent straight to the DLQ when invalid, since a retry cannot fix it.
 */
@Injectable()
export class RmqAckInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RmqAckInterceptor.name)

  constructor(@Inject(MetricsService) private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const rmq = context.switchToRpc().getContext<RmqContext>()
    const channel = rmq.getChannelRef()
    const message = rmq.getMessage()
    const event = rmq.getPattern()
    return next.handle().pipe(
      tap({
        complete: () => {
          channel.ack(message)
          this.metrics.countEvent(event, 'handled')
        },
      }),
      catchError((error: unknown) => {
        const invalid = error instanceof RpcException
        this.logger.error(
          `${event} ${invalid ? 'is invalid, moved to the DLQ' : 'failed, will be retried'}`,
          invalid ? JSON.stringify(error.getError()) : error,
        )
        this.metrics.countEvent(event, invalid ? 'invalid' : 'failed')
        Sentry.captureException(error)
        // reject, not nack: only reject counts towards the queue's delivery limit
        channel.reject(message, !invalid)
        return EMPTY
      }),
    )
  }
}
