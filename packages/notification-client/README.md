# @bitrate/notification-client

Nest module with `NotificationsProducer`, which publishes the events of `@bitrate/notification-contracts` to RabbitMQ.

```ts
NotificationClientModule.registerAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({ url: config.getOrThrow('RABBITMQ_URL') }),
})
```

```ts
constructor(private readonly notifications: NotificationsProducer) {}

await this.notifications.followed({
  follower: { id: follower.id, username: follower.username },
  followingId,
})
```

- Register it once, in a module that re-exports it: every registration opens a connection.
- Release events take `followerIds` of any length and are sent in parts of 1,000.
- A method rejects if the event is invalid or the broker does not answer within 5 seconds.
- The broker drops an event no queue is bound to, so start `notifications-service` once before the
  first publish: its durable queue then keeps events while the service is down.
