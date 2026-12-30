# @bitrate/support-service

The support assistant: web chat, Telegram, the knowledge index and the operator inbox, with its own
PostgreSQL. Decision: [ADR-0092](../docs/docs/architecture/0092-support-service.md).

**Not in use yet.** Production still runs the copy in `apps/api/src/modules/support`. Until the
switch, a change to one must be made in the other.

## Run

From the repository root, with `apps/support-service/.env` copied from `.env.example`:

```bash
docker compose -f infra/docker-compose.dev.yaml up -d rabbitmq postgres_support qdrant
pnpm --filter @bitrate/notification-contracts --filter @bitrate/support-core build
pnpm --filter @bitrate/support-service db:migration:deploy
pnpm --filter @bitrate/support-service start:dev
```

| URL | What |
|---|---|
| http://localhost:3011/swagger | HTTP routes |
| http://localhost:3011/health/ready | 503 while the database is unreachable |
| http://localhost:3012/internal/support/conversations | Operator API |

`SUPPORT_POSTGRES_PORT` moves the database if 5435 is taken; change `DATABASE_URL` to match.

## How it behaves

- **Two ports.** `3011` serves the chat and the Telegram webhook. `3012` serves only
  `/internal/*`, has no sign-in of its own and must be reachable by admin-api alone, which checks
  the operator and passes their id in `x-operator-id`.
- **Sign-in.** The chat reads the API's `user_access_token` cookie. A missing, expired or invalid
  one makes the visitor a guest, who keeps the conversation by the `x-support-token` header.
- **Without the assistant.** If its keys are missing, the provider fails or the monthly budget is
  spent, the conversation goes to an operator.
- **Telegram in.** The webhook answers once the broker has the message. Updates are processed one
  at a time; a repeated update is recognised by its id and answered once.
- **Telegram out.** Replies are stored with the message in `TelegramOutbox` and sent from there.
  A failed send is retried up to 10 times over about 5 minutes, then moves to
  `support_telegram_queue.dlq`, where it is kept for 7 days.
- **Broker down.** The web chat and the inbox work, Telegram replies wait in the outbox, and
  Telegram itself repeats the messages the webhook refused.
- **Several replicas.** A turn, the index build and the clean-up each take a row in `Lease`, so
  only one replica does them. Request limits are counted in memory by each replica.
- **Deleted accounts.** `user.purged` from the API deletes the user's conversations.
- **Queue settings.** RabbitMQ refuses to change the arguments of an existing queue: after editing
  them in `rabbitmq.config.ts`, delete the queue first.

## Check

```bash
pnpm --filter @bitrate/support-service check-types
pnpm --filter @bitrate/support-service lint
pnpm --filter @bitrate/support-service test
QDRANT_INT_URL=http://localhost:6333 pnpm --filter @bitrate/support-service test:int
```

`support:eval` measures how well the index answers a fixed set of questions. It calls OpenAI and
needs `OPENAI_API_KEY`.

The e2e tests run the whole service against a real broker and a migrated database. They consume the
service's own queues, so stop `start:dev` first:

```bash
DATABASE_URL=postgresql://admin:admin@localhost:5435/support \
RABBITMQ_URL=amqp://admin:admin@localhost:5672/bitrate \
JWT_SECRET=e2e-secret-value TRUST_PROXY_HOPS=1 \
  pnpm --filter @bitrate/support-service test:e2e
```
