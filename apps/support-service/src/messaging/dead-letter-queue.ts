import { Logger } from '@nestjs/common'
import { connect } from 'amqp-connection-manager'
import type { ConfirmChannel } from 'amqplib'
import { deadLetterQueue } from '../config/rabbitmq.config.js'

/** Messages carry what users wrote, so failed ones are kept only long enough to look at. */
const KEEP_FAILED_MS = 7 * 86_400_000

/** Creates the DLQ of `queue`, waiting for the broker if it is down. Nest declares only `queue`. */
export async function declareDeadLetterQueue(url: string, queue: string) {
  const logger = new Logger(declareDeadLetterQueue.name)
  const connection = connect([url])
  connection.on('connectFailed', ({ err }) =>
    logger.error(`RabbitMQ is unreachable, retrying: ${err.message}`),
  )
  const channel = connection.createChannel({
    setup: (raw: ConfirmChannel) =>
      raw.assertQueue(deadLetterQueue(queue), {
        durable: true,
        arguments: { 'x-queue-type': 'quorum', 'x-message-ttl': KEEP_FAILED_MS },
      }),
  })
  await channel.waitForConnect()
  await connection.close()
}
