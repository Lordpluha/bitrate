# @bitrate/notification-contracts

The events `apps/api` sends to `apps/notifications-service`: the exchange, event
names, zod schemas and types. Everything both sides have to agree on lives here and nowhere else.
Sending is `@bitrate/notification-client`'s job.

```ts
import { NOTIFICATION_EVENTS, type NotificationEvent } from '@bitrate/notification-contracts'

type Followed = NotificationEvent<'user.followed'>
```

To add an event, give it a name in `NOTIFICATION_EVENTS` and a schema in
`notificationEventSchemas`, then a method in `NotificationsProducer` and a handler in the service.
