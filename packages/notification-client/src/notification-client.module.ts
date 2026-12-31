import { NOTIFICATIONS_EXCHANGE } from '@bitrate/notification-contracts'
import { ConfigurableModuleBuilder, Module } from '@nestjs/common'
import { ClientProxyFactory, Transport } from '@nestjs/microservices'
import { NOTIFICATION_BROKER, NotificationsProducer } from './notifications.producer.js'

/** Options of `NotificationClientModule.register()` and `registerAsync()`. */
type NotificationClientOptions = {
  /** AMQP URL of the broker, vhost included. */
  url: string
}

const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<NotificationClientOptions>().build()

/** Provides `NotificationsProducer`. Each registration opens its own connection, so register once. */
@Module({
  providers: [
    NotificationsProducer,
    {
      provide: NOTIFICATION_BROKER,
      inject: [MODULE_OPTIONS_TOKEN],
      useFactory: ({ url }: NotificationClientOptions) =>
        ClientProxyFactory.create({
          transport: Transport.RMQ,
          options: {
            urls: [url],
            exchange: NOTIFICATIONS_EXCHANGE,
            wildcards: true,
            persistent: true,
          },
        }),
    },
  ],
  exports: [NotificationsProducer],
})
export class NotificationClientModule extends ConfigurableModuleClass {}
