import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import type { MicroserviceOptions } from '@nestjs/microservices'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { Logger } from 'nestjs-pino'
import { USER_ACCESS_COOKIE } from './auth/user-auth.guard.js'
import type { Env } from './config/env.schema.js'
import { type RabbitmqConfig, rabbitmqConfig } from './config/rabbitmq.config.js'
import { configureApp } from './configure-app.js'
import { declareDeadLetterQueue } from './dead-letter-queue.js'
import { NotificationModule } from './notification.module.js'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(NotificationModule, {
    bufferLogs: true,
  })
  app.useLogger(app.get(Logger))
  configureApp(app)
  const config = app.get<ConfigService<Env, true>>(ConfigService)

  const document = new DocumentBuilder()
    .setTitle('Bitrate notifications')
    .addCookieAuth(USER_ACCESS_COOKIE, undefined, USER_ACCESS_COOKIE)
    .build()
  SwaggerModule.setup('swagger', app, () => SwaggerModule.createDocument(app, document), {
    jsonDocumentUrl: 'swagger/json',
  })

  const { notifications } = app.get<RabbitmqConfig>(rabbitmqConfig.KEY)
  app.connectMicroservice<MicroserviceOptions>(notifications)

  // HTTP first: reading notifications must work while the broker is down
  await app.listen(config.get('PORT', { infer: true }))
  await declareDeadLetterQueue(
    config.get('RABBITMQ_URL', { infer: true }),
    notifications.options.queue,
  )
  await app.startAllMicroservices()
}
await bootstrap()
