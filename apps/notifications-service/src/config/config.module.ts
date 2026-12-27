import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { envSchema } from './env.schema.js'
import { rabbitmqConfig } from './rabbitmq.config.js'

/** Loads and validates the environment, and makes the typed configs injectable in every module. */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [rabbitmqConfig],
      validate: (env) => envSchema.parse(env),
    }),
  ],
})
export class AppConfigModule {}
