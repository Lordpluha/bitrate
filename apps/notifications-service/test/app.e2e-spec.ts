import { randomUUID } from 'node:crypto'
import { Controller, type INestMicroservice } from '@nestjs/common'
import {
  type ClientProxy,
  ClientProxyFactory,
  Ctx,
  EventPattern,
  type MicroserviceOptions,
  Payload,
  type RmqContext,
} from '@nestjs/microservices'
import { Test } from '@nestjs/testing'
import { vi } from 'vitest'
import { envSchema } from '../src/config/env.schema.js'
import { consumerOptions } from '../src/config/rabbitmq.config.js'

const { RABBITMQ_URL } = envSchema.pick({ RABBITMQ_URL: true }).parse(process.env)
const received: { routingKey: string; data: unknown }[] = []

@Controller()
class ProbeController {
  // the explicit type argument is what lets TypeScript accept a typed @Ctx() parameter
  @EventPattern<string>('probe.*')
  handle(@Payload() data: unknown, @Ctx() context: RmqContext) {
    received.push({ routingKey: context.getPattern(), data })
    context.getChannelRef().ack(context.getMessage())
  }
}

/** Needs a broker: `docker compose -f infra/docker-compose.dev.yaml up -d rabbitmq`. */
describe('RabbitMQ transport (e2e)', () => {
  const { transport, options } = consumerOptions(RABBITMQ_URL, {
    queue: `e2e-${randomUUID()}`,
    prefetchCount: 1,
  })
  let app: INestMicroservice
  let client: ClientProxy

  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [ProbeController] }).compile()
    /* the broker drops the test queue by itself a minute after the run */
    const queueOptions = {
      ...options.queueOptions,
      arguments: { ...options.queueOptions.arguments, 'x-expires': 60_000 },
    }
    app = module.createNestMicroservice<MicroserviceOptions>({
      transport,
      options: { ...options, exchange: 'e2e', queueOptions },
    })
    await app.listen()
    client = ClientProxyFactory.create({
      transport,
      options: { urls: options.urls, queue: options.queue, exchange: 'e2e', wildcards: true },
    })
    await client.connect()
  })

  afterAll(async () => {
    await client?.close()
    await app?.close()
  })

  it('routes an event to its wildcard handler', async () => {
    client.emit('probe.sent', { id: 1 })

    await vi.waitFor(() =>
      expect(received).toEqual([{ routingKey: 'probe.sent', data: { id: 1 } }]),
    )
  })
})
