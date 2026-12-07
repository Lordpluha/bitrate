# ADR-0084: Notifications as the second deliberate service boundary

Status: Proposed

Date: 2026-12-07

## Context

The [tech roadmap](../strategy/tech-roadmap.md) lists microservices under "What not to build"
and names the transcode worker as "the one split with an actual reason". That split is done
([ADR-0049](./0049-transcode-worker-process-boundary.md)), and the operator API has its own
process too ([ADR-0068](./0068-operator-api-process.md)). Both are process splits: same
repository, image, database and queues.

`modules/notifications` is the next module whose boundary is already in the code:

- **Callers only enqueue.** `friends`, `users` (follows), `releases` (publishing) and
  `tracks` (audio processing) depend on `NotificationsProducer`, which only adds a BullMQ job
  to the `notifications` queue. No module calls `NotificationsService` synchronously.
- **The messages have schemas.** `notifications.queue.ts` defines five jobs (`follow`,
  `friend-request`, `friend-accepted`, `new-release`, `release-published`) with zod parsers.
  The consumer drops malformed jobs as unrecoverable.
- **The data has one writer.** `notification` belongs to `notifications` (creates rows) and
  `me` (marks them read) in the [ADR-0060](./0060-api-data-write-ownership.md) ownership map.
- **It is small.** Producer, consumer and service are about 420 lines.

What ties it to the monolith is reading, not calling. The job payloads carry ids only
("the consumer re-reads the rows"), so the consumer reads `user`, `userFollow`, `friendship`,
`friendRequest`, `track`, `album` and `userFollowedArtist`, and imports `PUBLIC_TRACK_WHERE`,
`PUBLIC_ALBUM_WHERE` and `findApprovedFollowerMessage` from `tracks`, `albums` and
`promotion`. The release fan-out reads every follower of an artist and inserts rows in
chunks of 1,000 inside the public API process, which also serves listener traffic.

Notification work is about to grow in a direction the API process should not carry:
push delivery for the mobile app (APNs/FCM keys, provider rate limits, token cleanup),
email through `infra/mail`, possibly Telegram, and retries per channel. Production is one
k3s node ([ADR-0081](./0081-single-node-k3s-production.md)) with a 99.5% availability target,
so any new process has to justify its memory.

## Decision

Notifications get a service boundary in three phases. Phases 1 and 2 are decided here;
phase 3 is a direction that starts only on one of its triggers and gets its own ADR.

### Phase 1 — self-contained events (inside the current API)

- Job payloads carry what the notification needs at the moment the event happens: actor id,
  display name and avatar key for follow and friend events; artist id and name, title, cover
  key and visibility for release events; the approved follower message for
  `release-published`. Producers read these values; they already have them in the
  transaction that raises the event.
- Each schema gets a `v` field. The consumer accepts the current and previous version for one
  release, so producers and consumer can deploy in either order.
- Idempotency stays in the consumer (the existing "already notified" checks), keyed by
  payload fields instead of re-read rows.
- The consumer keeps exactly one cross-module read: the follower list for release fan-out
  (`userFollowedArtist`, owned by `artists`). It stops importing from `tracks`, `albums` and
  `promotion`; an architecture test (the `app-surfaces.unit-spec.ts` pattern) fails if
  `modules/notifications` imports another `@modules/*` path.
- Phase 1 changes no runtime topology and is worth doing even if phase 2 never ships.

### Phase 2 — its own process, same image and database

- `main.notifications.ts` boots a `NotificationsAppModule`: config, logging, Sentry, BullMQ,
  Prisma and the notifications consumer, with no HTTP routes except health and metrics
  (reusing the worker's `worker-http.server.ts` pattern).
- `AppModule` imports only the producer (`NotificationsQueueModule`); the consumer leaves the
  public API process. The surface spec fails if the public process registers the
  notifications `@Processor`.
- k3s: a `notifications` Deployment from the same image, its own Prometheus job and deploy
  health gate, like `worker` and `admin-api`. Resource requests sized from the admin-api
  baseline (100m / 256Mi) and adjusted after a week of metrics.
- The listener inbox (`GET /me/notifications`, mark read) stays in the public API and reads
  the shared table. No routing change.
- Rollback: an env switch `NOTIFICATIONS_CONSUMER_IN_API=true` re-registers the consumer in
  the API process, the same way `AUDIO_PROCESSING_WORKER_ENABLED` did for the worker.

### Phase 3 — own data (direction, triggered)

Triggers, any one of: push or email delivery ships; release fan-out visibly affects API or
database latency; notifications need a deploy cadence apart from the API.

Direction, to be confirmed in its own ADR: a `notifications` Postgres schema owned only by
the service; the inbox routes served by the service behind nginx; a local follower
projection kept from `artist-followed` / `artist-unfollowed` events; and a `user-deleted`
event replacing the `onDelete: Cascade` from `Notification` to `User`, so account purge still
removes notifications.

## Consequences

- If accepted, the roadmap's "What not to build" entry changes from "the transcode worker is
  the one split" to naming notifications as the second deliberate one, phases 1–2 only.
  Microservices in general stay on that list.
- Payloads get larger and become a contract. A field a producer stops sending breaks the
  consumer, so schemas are versioned and changed like API contracts.
- Notification text is a snapshot of the event. A later rename does not rewrite old
  notifications; this matches how notifications already read today (title and body are
  stored strings).
- Phase 2 adds one Node process to the single node. Listener requests no longer share an
  event loop with release fan-out.
- `me` still writes `notification.readAt` until phase 3; the ADR-0060 ownership entry stays
  `['me', 'notifications']` until then.
- Artist-side notifications (`releases/artist-notifications.*`, derived from release state)
  are out of scope and stay in `releases`.

## Alternatives considered

- **Do nothing** — the module works and the load is small. Rejected because push and email
  delivery would land inside the public API process, which is the expensive moment to split.
- **Run the consumer in the existing transcode worker** — no new process, but it ties
  notification latency to long audio jobs and breaks ADR-0049's rule that the worker runs
  only the conversion pipeline.
- **A separate repository and database now** — the strongest isolation, but the follower
  fan-out and account purge need a projection and new events first; that is phase 3 work
  without a trigger yet.
- **Thin events plus HTTP calls back into the API** — keeps payloads small, but every
  notification would depend on the API being up and adds synchronous coupling the queue
  currently avoids.
- **Support assistant first** — it is also loosely coupled
  ([ADR-0074](./0074-support-assistant-core-and-channels.md)), but ADR-0074 already rejected
  its own deployment for now, and it has no event contract to build on.
