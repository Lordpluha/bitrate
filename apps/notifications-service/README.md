# @bitrate/notifications-service

Consumes events from RabbitMQ, stores notifications in its own PostgreSQL and serves them to their
owner over HTTP. The API hands notifications over once its `RABBITMQ_URL` is set; until then it
handles them itself, through BullMQ and its own table.

The events come from `@bitrate/notification-contracts`; the API sends them with
`@bitrate/notification-client`.

Decisions: [ADR-0090](../docs/docs/architecture/0090-notifications-service.md) (this service),
[ADR-0085](../docs/docs/architecture/0085-independent-services-support-first.md)
(services) and [ADR-0086](../docs/docs/architecture/0086-rabbitmq-replaces-bullmq.md) (RabbitMQ).

## Run

From the repository root, with `apps/notifications-service/.env` copied from `.env.example`:

```bash
docker compose -f infra/docker-compose.dev.yaml up -d rabbitmq postgres_notifications
pnpm --filter '@bitrate/notification-*' build
pnpm --filter @bitrate/notifications-service db:migration:deploy
pnpm --filter @bitrate/notifications-service start:dev
```

| URL | What |
|---|---|
| http://localhost:3010/swagger | HTTP routes |
| http://localhost:3010/health/ready | 503 while the database is unreachable |
| http://localhost:15672 | RabbitMQ UI (admin / admin) |

If a port is taken, set `RABBITMQ_PORT`, `RABBITMQ_UI_PORT` or `NOTIFICATIONS_POSTGRES_PORT` for
compose and change the matching URL in `.env`.

## Connect the API

1. Start this service. Its first start creates the queue; events sent before that are lost.
2. Set `RABBITMQ_URL` of the public API to the same broker and restart it. From then on new
   notifications are stored here. The worker and the operator API do not need it.
3. Send the clients to one address that combines both. In development it is `api-edge`:

   ```bash
   docker compose -f infra/docker-compose.dev.yaml up -d api-edge
   ```

   Then use http://localhost:3080 instead of http://localhost:3000 as `NEXT_PUBLIC_API_URL`
   (web player) and `VITE_API_URL` (desktop). Production does it through
   `NOTIFICATIONS_SERVICE`: see the [runbook](../../infra/k8s/README.md#notifications-service).

## Move the old notifications

`prisma/import-from-api.sql` copies the API's `Notification` table with the same ids. It needs
`psql` and the URLs of both databases:

```bash
psql "$API_DATABASE_URL" -c 'COPY (SELECT "id", "userId", "type", "title", "body", "payload",
  "readAt", "createdAt" FROM "Notification") TO STDOUT' |
  psql "$SERVICE_DATABASE_URL" -f apps/notifications-service/prisma/import-from-api.sql
```

Order: set `RABBITMQ_URL` on the API, run the import, switch the nginx route, run the import once
more. The second run picks up what was read or written in between; rows are never doubled. Compare
`received` and `present` in the output. Drop the API's table in a later release.

## How it behaves

- **Sign-in.** The routes accept the API's `user_access_token` cookie. `JWT_SECRET` and
  `JWT_ACCESS_EXPIRES_IN` must equal the API's. A sign-out takes effect when the token expires.
- **Repeated events.** `dedupeKey` keeps a second row from appearing. Reading a follow or an
  accepted friend request frees its key, so the next one notifies again.
- **Failures.** A failed message is retried up to 10 times over about 5 minutes, then moves to
  `notifications_queue.dlq`. An invalid one goes there at once.
- **Deleted accounts.** `user.purged` removes everything stored for the user.
- **Broker down.** Events wait in the API's `NotificationOutbox` table and are sent once the broker
  is back. Reading notifications keeps working.
- **Rate limit.** 100 requests a minute per address, counted in memory by each replica.
- **Metrics.** `/metrics` needs `METRICS_TOKEN` as a bearer token and is off without it.
- **Queue settings.** RabbitMQ refuses to change the arguments of an existing queue: after editing
  them in `rabbitmq.config.ts`, delete the queue first.

## Check

```bash
pnpm --filter @bitrate/notifications-service check-types
pnpm --filter @bitrate/notifications-service lint
```

The e2e tests run the whole service against a real broker and a migrated database. They need `psql`,
use their own exchange, queue and users, and can share the development containers:

```bash
DATABASE_URL=postgresql://admin:admin@localhost:5434/notifications \
RABBITMQ_URL=amqp://admin:admin@localhost:5672/bitrate \
JWT_SECRET=e2e-secret-value METRICS_TOKEN=e2e-metrics-token-0000000000000000 \
  pnpm --filter @bitrate/notifications-service test:e2e
```
