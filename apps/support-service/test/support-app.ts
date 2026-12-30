import { randomUUID } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { ConfigService } from '@nestjs/config'
import { JwtService, type JwtSignOptions } from '@nestjs/jwt'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import { AppModule } from '../src/app.module.js'
import { USER_ACCESS_COOKIE } from '../src/auth/optional-user.guard.js'
import type { Env } from '../src/config/env.schema.js'
import { type RabbitmqConfig, rabbitmqConfig } from '../src/config/rabbitmq.config.js'
import { configureApp } from '../src/configure-app.js'
import { InternalServer } from '../src/internal/internal-server.js'
import { declareDeadLetterQueue } from '../src/messaging/dead-letter-queue.js'

/** The whole service on real ports, with its consumers running, as `main.ts` starts it. */
export async function startSupportApp() {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile()
  const app = module.createNestApplication<NestExpressApplication>({ logger: false })
  configureApp(app)
  const config = app.get<ConfigService<Env, true>>(ConfigService)
  const { telegram, users } = app.get<RabbitmqConfig>(rabbitmqConfig.KEY)
  for (const consumer of [telegram, users]) {
    app.connectMicroservice(consumer)
    await declareDeadLetterQueue(
      config.get('RABBITMQ_URL', { infer: true }),
      consumer.options.queue,
    )
  }
  await app.listen(0)
  const internalPort = config.get('INTERNAL_PORT', { infer: true })
  await app.get(InternalServer).listen(app.getHttpAdapter().getInstance(), internalPort)
  await app.startAllMicroservices()
  const { port } = app.getHttpServer().address() as AddressInfo
  return {
    app,
    publicUrl: `http://127.0.0.1:${port}`,
    internalUrl: `http://127.0.0.1:${internalPort}`,
    /** The cookie the API gives a signed-in listener. */
    cookieOf: (userId: string = randomUUID(), claims: object = {}, options: JwtSignOptions = {}) =>
      `${USER_ACCESS_COOKIE}=${app.get(JwtService).sign({ sub: userId, type: 'user', ...claims }, options)}`,
  }
}
