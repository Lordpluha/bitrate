# ADR-0086: RabbitMQ replaces BullMQ

Status: Accepted

Date: 2026-12-21

## Context

All background work in `apps/api` runs on BullMQ: 13 queues, 12 processors and 7 job
schedulers. Redis serves them together with the cache, throttling and locks.

- **Production Redis keeps no data across restarts.** In `infra/k8s/base/redis.yaml` its data
  directory is an `emptyDir`, with no AOF and no `maxmemory-policy`. BullMQ's production guide
  requires AOF persistence and `noeviction`. As deployed, a recreated Redis pod loses every
  waiting, delayed and scheduled job. Schedules come back only because consumers upsert them
  on start, and runs missed in the meantime are skipped.
- **Services need a broker of their own.** Under
  [ADR-0085](./0085-independent-services-support-first.md), services own their databases. A
  queue that lives inside one service's store cannot carry events between services.

The owner decided that BullMQ leaves the project and that Redis becomes a cache only.

## Decision

1. **Broker.** RabbitMQ 4.4 or newer, as one node: a StatefulSet with a PVC in k3s
   ([ADR-0081](./0081-single-node-k3s-production.md)), and a compose service for local
   development. The management UI is never published outside the cluster.
2. **Quorum queues only.**
   - **Retries.** Use the quorum queues' built-in delayed retry, with back-off.
   - **Failures.** After `delivery-limit`, a message is dead-lettered through a dead-letter
     exchange into that queue's DLQ.
   - **Delayed delivery.** Use the `x-opt-delivery-time` header.
   - **No plugins.**
3. **At-least-once delivery.**
   - **Publishing.** Messages are persistent, and the publisher waits for confirms.
   - **Writes before a message.** A producer whose message follows a database write uses a
     transactional outbox in its own database.
   - **Acknowledgement.** Consumers acknowledge manually, after the work is done. The Nest RMQ
     transport defaults to `noAck: true`, so it has to be turned off explicitly.
   - **Duplicates.** Consumers are idempotent by message id or by domain keys. RabbitMQ has no
     equivalent of BullMQ's `jobId` deduplication.
4. **Message contracts.** Messages are zod schemas in `packages/events`, with a version field.
   A consumer accepts the current version and the previous one for one release.
5. **Scheduled work is not a message.**
   - **Library.** `@nestjs/schedule` runs it inside the owning process.
   - **One run per tick.** `@nestjs/locks` `@OnOneInstance()` keeps the lease in that
     service's PostgreSQL. `@WithoutOverlapping()` is added where a run can outlast its
     interval.
   - **Retries.** A failed run is retried at the next tick, so scheduled jobs have to be
     idempotent.
6. **The client library is chosen by a spike before the first migration.**
   - **First choice.** Keep the `@nestjs/microservices` RMQ transport if it supports quorum
     queues, publisher confirms, the delivery-time header and topic exchanges.
   - **Fallback.** Otherwise `@golevelup/nestjs-rabbitmq` or `amqplib`.
   - **Also checked.** The spike also checks the Prisma lease store for `@nestjs/locks`.
   - **Where the result goes.** It is appended to this record.
7. **Migration order.**
   - **First: support's three queues** (`support-telegram`, `support-knowledge`,
     `support-retention`). They move with `apps/support-service`. Telegram sends go to
     RabbitMQ. Knowledge ingest (on start, then every 15 minutes) and retention (every 6
     hours) become schedules.
   - **Later: the remaining queues of `apps/api`**, one queue at a time, in later epics:
     `audio-processing` with its dead-letter queue, `stuck-tracks`, `notifications`,
     `release-publishing`, `promotion`, `account-purge`, `listening-stats`,
     `playback-events-retention` and `audit-retention`.
   - **Until a queue moves,** it stays on BullMQ with Redis as deployed today. The owner
     accepts the job-loss risk described above and chose no interim persistence fix.
8. **When the last queue has moved,** `bullmq` and `@nestjs/bullmq` are removed and Redis is
   configured as a cache.

## Consequences

- **Resources.** One more stateful process on the single node. The broker's disk has the same
  single point of failure as PostgreSQL.
- **Rebuilt per queue.** BullMQ features that each migrated queue has to rebuild:
  - `jobId` deduplication, replaced by idempotent consumers;
  - job schedulers, replaced by `@nestjs/schedule`;
  - the audio-processing dead-letter queue that the operator panel reads;
  - the worker metrics that read queue counts from BullMQ.
- **Long jobs.** The broker's consumer acknowledgement timeout must exceed the longest job.
  Transcoding holds a 10-minute lock today.
- **Outbox.** A producer that used to enqueue next to a database write now writes an outbox
  row in the same transaction. A relay publishes it.
- **Two queue stacks for a while.** Until the last epic, both RabbitMQ and BullMQ run in
  production. Each queue lives in exactly one of them.

## Alternatives considered

- **Keep BullMQ and fix Redis** (AOF, a PVC, `noeviction` on a separate Redis) — it closes
  the loss, but it is not a broker between services with separate databases. The owner wants
  Redis as a cache only.
- **BullMQ on its PostgreSQL backend** — durable, and it would keep the code. But jobs would
  live in one service's database, which other services must not connect to, and the owner is
  removing BullMQ.
- **Kafka** — built for replayable event streams. This workload is task queues:
  - per-message acknowledgement;
  - jobs that run for minutes;
  - delayed retries.

  Kafka handles these through offsets per partition and hand-made retry topics, and its JVM
  footprint is heavier on one node.
- **The Nest Redis or TCP transports** — they do not store messages, so a message sent while
  the consumer is down is lost.
- **The delayed-message-exchange plugin** — RabbitMQ 4.4 quorum queues provide delayed retry
  and delivery time natively.
