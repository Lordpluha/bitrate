import { NOTIFICATIONS_EXCHANGE } from '@bitrate/notification-contracts'
import { type ConfigType, registerAs } from '@nestjs/config'
import { type RmqOptions, Transport } from '@nestjs/microservices'

/** Topic exchange of the messages the service sends to itself. */
export const SUPPORT_EXCHANGE = 'support'

/** Settings that differ from queue to queue. */
type QueueConfig = { queue: string; exchange: string; prefetchCount: number }

/** Retries before a message goes to the DLQ: about five minutes with the delays below. */
const DELIVERY_LIMIT = 10
/** Delay before the first retry; every next one is longer by the same amount. */
const RETRY_DELAY_MS = 5_000
const MAX_RETRY_DELAY_MS = 60_000

/** Queue that keeps the messages `queue` could not process. */
export const deadLetterQueue = (queue: string) => `${queue}.dlq`

/**
 * Consumer settings required by ADR-0086: a durable quorum queue, manual acknowledgement, delayed
 * retries and a dead-letter queue. RabbitMQ refuses to change these arguments on an existing
 * queue, so a change here needs the queue deleted first.
 */
function consumerOptions(url: string, { queue, exchange, prefetchCount }: QueueConfig) {
  return {
    transport: Transport.RMQ,
    options: {
      urls: [url],
      queue,
      exchange,
      prefetchCount,
      queueOptions: {
        durable: true,
        arguments: {
          'x-queue-type': 'quorum',
          'x-delivery-limit': DELIVERY_LIMIT,
          'x-delayed-retry-type': 'failed',
          'x-delayed-retry-min': RETRY_DELAY_MS,
          'x-delayed-retry-max': MAX_RETRY_DELAY_MS,
          // the default exchange delivers straight to the queue named by the routing key
          'x-dead-letter-exchange': '',
          'x-dead-letter-routing-key': deadLetterQueue(queue),
          // at-least-once works only together with reject-publish
          'x-dead-letter-strategy': 'at-least-once',
          'x-overflow': 'reject-publish',
        },
      },
      wildcards: true,
      noAck: false,
    },
  } satisfies RmqOptions
}

/** Every queue this service consumes, one key per queue. */
export const rabbitmqConfig = registerAs('rabbitmq', () => {
  // AppConfigModule has validated the environment by the time this runs
  const url = process.env.RABBITMQ_URL
  return {
    /** One at a time: a contact's messages are answered in order. */
    telegram: consumerOptions(url, {
      queue: 'support_telegram_queue',
      exchange: SUPPORT_EXCHANGE,
      prefetchCount: 1,
    }),
    /** `user.purged`, which the API publishes to the notifications exchange (ADR-0092). */
    users: consumerOptions(url, {
      queue: 'support_users_queue',
      exchange: NOTIFICATIONS_EXCHANGE,
      prefetchCount: 10,
    }),
  }
})

/** Inject with `@Inject(rabbitmqConfig.KEY)`. */
export type RabbitmqConfig = ConfigType<typeof rabbitmqConfig>
