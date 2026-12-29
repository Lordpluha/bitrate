# ADR-0090: Notifications is the first extracted service, with its own data

Status: Accepted

Date: 2026-12-26

> **2026-12-27:** the cutover is done. Production has served notifications from the service since
> v3.4.0, and the `NOTIFICATIONS_SERVICE` switch, the BullMQ path and the API's own routes are
> removed. The API's `Notification` table goes one release later, because pods of the previous
> version still read it during a deploy. The service's OpenAPI document is now part of
> `packages/contracts`.

## Context

[ADR-0085](./0085-independent-services-support-first.md) put support first, because the
notifications consumer read eight models of other modules and had no self-contained events. Both
obstacles are gone: the producers already hold every value a notification needs, so the events
can carry them. Notifications is also the smaller extraction and the first user of the RabbitMQ
conventions of [ADR-0086](./0086-rabbitmq-replaces-bullmq.md), which support reuses.

## Decision

`apps/notifications-service` stores and serves listener notifications. It follows ADR-0085 and
ADR-0086 except where this record says otherwise.

- **Data.** The service owns the `Notification` table in its own PostgreSQL. It never reads the
  API's database. The text of a notification is a snapshot of the event.
- **Events.** The API publishes `user.followed`, `friend.requested`, `friend.accepted`,
  `release.published` and `user.purged` to a topic exchange. The API resolves the followers of a
  release and sends them in groups, so the service needs no copy of the follower list.
- **Packages.** `@bitrate/notification-contracts` holds the versioned zod schemas, and
  `@bitrate/notification-client` the producer. ADR-0085 named one shared `packages/events`; a
  package per service keeps a change to one contract from rebuilding every service.
- **Outbox.** The API writes an event to its `NotificationOutbox` table in the transaction that
  causes it. The public API process relays the rows, at least once. The consumer drops repeats by
  a unique `dedupeKey`. The one exception is a track published by the audio worker: its event is
  stored just after the conversion's own transaction.
- **Access.** `/v1/me/notifications*` goes from the edge to the service. The service verifies the
  listener's access token itself, as ADR-0085 describes. There are no operator routes.
- **Tooling.** ESM and Vitest, the defaults of NestJS 12, instead of ADR-0085's CommonJS and Jest.
  Biome, Prisma and the image build stay as in the API.
- **Rate limits.** The edge limits by address. The service adds the API's default limit, counted in
  memory per replica, and does not connect to Redis.
- **Switching on.** `NOTIFICATIONS_SERVICE` moves production through `idle`, `write` and `live`
  without downtime; each step is a deploy and can be undone
  ([runbook](https://github.com/Lordpluha/bitrate/blob/develop/infra/k8s/README.md#notifications-service)).
  Until then the API handles notifications itself, from the same outbox through BullMQ.

## Consequences

- A domain change and its notification are committed together. A broker outage delays
  notifications and account purges in the service, but blocks neither the API nor the purge.
- Production runs a broker, a second PostgreSQL and one more Node process on the single node.
- Backups cover both databases, at different moments. After a restore of one of them,
  notifications can refer to rows the other does not have; the clients already tolerate that.
- `JWT_SECRET` is now shared with one service. Support will be the second one that verifies
  tokens, which is ADR-0085's trigger for asymmetric signing.
- The service's OpenAPI document joins `packages/contracts` when the API's own routes are removed:
  until then both declare the same paths.
- After the cutover a later change removes the BullMQ path, the API's routes and its
  `Notification` table.

## Alternatives considered

- **A process split first, own data later** (the draft in pull request #767) — it would have moved
  the consumer twice and still shared the database.
- **The service keeps a projection of followers** — it needs follow and unfollow events and a
  backfill, only to compute a list the API already has.
- **Publishing directly, without an outbox** — an event is lost when the broker is down or the
  process stops after the commit.
