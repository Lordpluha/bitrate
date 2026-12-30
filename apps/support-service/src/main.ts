import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import type { MicroserviceOptions } from '@nestjs/microservices'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { Logger } from 'nestjs-pino'
import { AppModule } from './app.module.js'
import { USER_ACCESS_COOKIE } from './auth/optional-user.guard.js'
import type { Env } from './config/env.schema.js'
import { type RabbitmqConfig, rabbitmqConfig } from './config/rabbitmq.config.js'
import { configureApp } from './configure-app.js'
import { InternalServer } from './internal/internal-server.js'
import { declareDeadLetterQueue } from './messaging/dead-letter-queue.js'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true })
  app.useLogger(app.get(Logger))
  configureApp(app)
  const config = app.get<ConfigService<Env, true>>(ConfigService)

  const document = new DocumentBuilder()
    .setTitle('Bitrate support')
    .addCookieAuth(USER_ACCESS_COOKIE, undefined, USER_ACCESS_COOKIE)
    .build()
  SwaggerModule.setup('swagger', app, () => SwaggerModule.createDocument(app, document), {
    jsonDocumentUrl: 'swagger/json',
  })

  const { telegram, users } = app.get<RabbitmqConfig>(rabbitmqConfig.KEY)
  for (const consumer of [telegram, users]) app.connectMicroservice<MicroserviceOptions>(consumer)

  // HTTP first: the web chat and the inbox must work while the broker is down
  await app.listen(config.get('PORT', { infer: true }))
  await app
    .get(InternalServer)
    .listen(app.getHttpAdapter().getInstance(), config.get('INTERNAL_PORT', { infer: true }))
  for (const { options } of [telegram, users]) {
    await declareDeadLetterQueue(config.get('RABBITMQ_URL', { infer: true }), options.queue)
  }
  await app.startAllMicroservices()
}
await bootstrap()
