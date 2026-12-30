# ADR-0085: Independent services, starting with support

Status: Accepted

Date: 2026-12-21

> Amended by [ADR-0090](./0090-notifications-service.md): notifications was extracted before support,
> with ESM and Vitest and with its own contract package instead of `packages/events`.
>
> Amended by [ADR-0092](./0092-support-service.md): support uses no Redis, and the move to EdDSA is
> deferred although support is the second service that verifies tokens.

## Context

Three records say Bitrate does not split into services. The
[tech roadmap](../strategy/tech-roadmap.md) lists microservices under "What not to build".
[ADR-0049](./0049-transcode-worker-process-boundary.md) calls the transcode worker "not a
precedent for further services". [ADR-0074](./0074-support-assistant-core-and-channels.md)
rejected a separate support deployment. Both splits that exist are process splits: the
worker (ADR-0049) and the operator API ([ADR-0068](./0068-operator-api-process.md)). They
use the same repository, image, database and queues.

The owner wants independent services, for four reasons:

- learning service architecture on a real system;
- releasing and rolling back a part of the backend without the API;
- isolating load and failures, so that slow AI providers, Qdrant or Telegram cannot degrade
  the public API;
- scaling a part on its own.

A process split delivers only the last reason, and only partly, because the database and the
release stay shared.

Support is the first candidate because its data is already isolated:

- `modules/support` is the only writer and reader of `SupportConversation`,
  `SupportMessage` and `SupportTicket`. Operators reach those rows only through
  `SupportInboxService`.
- It never joins `User`. It stores `userId`, and the only coupling is the
  `onDelete: Cascade` foreign key.
- It is the only user of Qdrant. Its external dependencies are the AI SDK providers
  (Anthropic, OpenAI), Qdrant and the Telegram Bot API.

Notifications was considered first and rejected for now. Its consumer reads eight models
owned by other modules (`user`, `userFollow`, `friendship`, `friendRequest`, `track`,
`album`, `userFollowedArtist`, `promotionPlan`), so it needs self-contained events before it
can have its own data.

## Decision

### What a service is

1. **A workspace package in standard Nest mode.**
   - **Package.** Each service is `apps/<name>-service`, `@bitrate/<name>-service`, with its
     own `package.json`, `nest-cli.json`, `tsconfig` and `CHANGELOG.md`. It uses the same
     tooling as `apps/api`: Jest, Biome, CommonJS and Prisma.
   - **Image.** It has its own image, built with
     `turbo prune @bitrate/<name>-service --docker`, and its own changeset versioning.
   - **Not Nest CLI monorepo mode.** That mode shares one `package.json`, so it would break
     `turbo prune`, `pnpm --filter` and per-package changesets.
2. **Its own data.** Each service has its own PostgreSQL instance: a StatefulSet with a PVC in
   the same k3s cluster ([ADR-0081](./0081-single-node-k3s-production.md)).
   - Its own Prisma schema and migrations.
   - No other process connects to that instance.
   - Rows in other services are referenced by id. There are no foreign keys across
     services.
3. **Asynchronous by default.**
   - **Events.** Services exchange events over RabbitMQ
     ([ADR-0086](./0086-rabbitmq-replaces-bullmq.md)). The schemas are versioned zod schemas
     in `packages/events`.
   - **Synchronous HTTP.** Allowed only where a caller needs an answer. It goes to an
     internal port that is not published outside the cluster.
4. **Public traffic goes straight to the service.** The nginx edge routes the service's
   public paths to it, so a failed API does not take the service down. Client URLs do not
   change.
5. **One extraction at a time.** Each extraction gets its own ADR that names its data, its
   events and its access. The rest of `apps/api` stays a modular monolith.

### Cross-cutting rules

- **User access tokens.** The service verifies the access token itself: the same HS256
  signature and `JWT_SECRET` as the API, with `type: 'user'`.
  - It does not look up the session row, which lives in the API's database. A sign-out, ban
    or account deletion therefore takes effect when the access token expires
    (`JWT_ACCESS_EXPIRES_IN`, 5 minutes by default).
  - Sharing the secret is a deliberate, temporary choice. A token forged with a leaked secret
    is still refused by the API, because every API guard also matches a session row by the
    token's hash. The exposure is limited to the services that hold the secret.
  - We move to asymmetric signing (EdDSA, keys selected by `kid`, a public key per service)
    when a second service verifies tokens, or when the secret has to rotate without
    coordinating deployments.
- **Operator access.** Operator endpoints stay in the operator API (ADR-0068), with
  `@AdminAuth()` and `@RequirePermission()` unchanged.
  - The operator API calls the service's internal HTTP API and passes the operator's id in a
    header. A NetworkPolicy lets only the operator API reach that port.
  - The operator contract and `apps/admin` do not change. Staff authentication is not
    shared with services.
- **User deletion.** The API publishes `user.purged` through an outbox, in the same
  transaction as the account purge, after the grace period. Each service deletes that user's
  data. This replaces the cascades from service tables to `User`.
- **Contracts.** Each service publishes its own OpenAPI document. `packages/contracts`
  generates one file per service and exports `ApiPaths` and `ApiSchemas` as their union.
  Client imports do not change. A type test fails if two documents declare the same path or
  the same schema name.
- **Redis.**
  - Services use the existing Redis instance only for short-lived data. Each service works
    under its own key prefix and its own ACL user.
  - Losing this data must be harmless: locks, rate-limit counters, throttler state.
  - Anything that has to survive a Redis restart lives in the service's PostgreSQL.
- **Observability** follows the API:
  - pino logs;
  - a separate Sentry project per service;
  - `/health/live`, `/health/ready` and a `/metrics` endpoint behind `METRICS_TOKEN`;
  - its own Prometheus job.
- **Cutover.** A short downtime of the moved feature is accepted:
  1. maintenance mode;
  2. copy the rows;
  3. switch the edge;
  4. verify;
  5. drop the old tables in a later API migration.

### The first service: `apps/support-service`

- **Code it takes over.** The chat, knowledge, retention, Telegram and inbox code of
  `modules/support`, built on `@bitrate/support-core` (ADR-0074's package decision stands).
- **Data it owns.** `SupportConversation`, `SupportMessage` and `SupportTicket`, plus the
  monthly AI budget, which moves from a Redis counter into PostgreSQL. It also owns Qdrant,
  together with its credentials and its Deployment.
- **Public routes.** `/v1/support/*`, including the Telegram webhook. For the server-sent
  events stream, edge buffering is off.
- **Internal routes.** The operator inbox routes behind admin-api's
  `admin/support/conversations*`.
- **Redis prefix.** `support:`, for the turn lock, the Telegram contact rate and the
  throttler.

## Consequences

- **What this replaces.** This record supersedes:
  - the "Microservices" entry of the tech roadmap's "What not to build";
  - ADR-0049's sentence that the worker is not a precedent;
  - ADR-0074's rejection of a separate support deployment.

  ADR-0074's core package and channel design are unchanged.
- **Resources.** The single node runs more: a RabbitMQ broker, one PostgreSQL instance per
  service and one Deployment per service. Memory requests are set from metrics after the
  first week.
- **Secret rotation.** `JWT_SECRET` exists in two places, so changing it requires a
  coordinated rollout of the API and the services.
- **Delayed revocation.** In support, a revoked session can keep writing for up to the
  access-token lifetime.
- **Consistency.** Data that crosses services is eventually consistent. Every consumer has to
  be idempotent.
- **Operator support depends on the operator API**, like the rest of the panel.
- **Ownership map.** [ADR-0060](./0060-api-data-write-ownership.md)'s ownership map loses
  the support models when the tables leave `apps/api`.
- **Local development** gains the service, its database and RabbitMQ, in compose and in the
  Taskfile.
- **Out of scope:**
  - notifications, which is the next candidate and gets its own ADR;
  - asymmetric signing;
  - a separate identity provider;
  - any other module.

## Alternatives considered

- **Nest CLI monorepo mode** (one `nest-cli.json` and `package.json` for several
  applications) — it conflicts with pnpm workspaces, `turbo prune` and per-package
  changesets.
- **A process split only** (a second entrypoint, as in ADR-0049) — the database and the
  release stay shared, so it serves neither independent releases nor isolated data.
- **The shared PostgreSQL instance with a schema per service** — cheaper. The owner chose a
  separate instance so that one service's load, migrations or outage cannot touch another's
  data.
- **Notifications first** — it reads eight models of other modules. See Context.
- **The API as a gateway in front of an internal-only service** — simpler authentication,
  but the support chat would fail together with the API.
- **Asymmetric signing, or an identity provider, now** — deferred. Shared verification is
  enough for one service; see the trigger above.
- **Permissions in staff tokens, or nginx `auth_request` for operators** — either would
  change how staff authenticate. Proxying through the operator API changes nothing there.
- **Separate repositories** — shared packages (`contracts`, `support-core`, `events`) would
  need a registry and versioning across repositories.
