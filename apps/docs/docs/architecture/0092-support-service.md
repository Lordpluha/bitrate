# ADR-0092: Support moves into its own service

Status: Proposed

Date: 2026-12-30

## Context

[ADR-0085](./0085-independent-services-support-first.md) named support as a service of its own.
[ADR-0090](./0090-notifications-service.md) extracted notifications first and left working
conventions behind: a service package, a broker, an outbox, a second PostgreSQL and a production
runbook. Support still runs in `apps/api`, where a slow AI provider, Qdrant or Telegram shares a
process with playback, and any change to the assistant needs an API release.

This record fixes what ADR-0085 left open for support and where support differs from it.

## Decision

`apps/support-service` runs the support assistant: web chat, Telegram channel, knowledge index,
retention and the operators' inbox. It follows ADR-0085, ADR-0086 and ADR-0090 except where this
record says otherwise.

- **Data.** The service owns `SupportConversation`, `SupportMessage`, `SupportTicket` and the
  monthly AI budget in its own PostgreSQL, and is the only client of Qdrant. `userId` is a plain
  id without a foreign key.
- **No Redis.** ADR-0085 allowed it for short-lived data. The turn lock and the Telegram contact
  rate become rows with an expiry in the service's PostgreSQL, and the request limits are counted
  in memory per replica, as in notifications-service. One dependency less can stop the chat.
- **Public access.** The edge sends `/v1/support/*`, the Telegram webhook included, to the service,
  with response buffering off for the event stream. URLs do not change.
- **Token verification.** HS256 with the shared `JWT_SECRET`. ADR-0085 made a second verifying
  service the trigger for EdDSA; the owner deferred that move, so this extraction does not change
  how anyone signs in. The secret now lives in three places and rotates in all of them at once.
- **Operator access.** The operator API keeps its `admin/support/*` routes, permissions and
  contract, and calls the service over HTTP. The internal routes listen on a second port that the
  edge does not proxy and a NetworkPolicy opens to `admin-api` only. The operator's id travels in a
  header. When the service is down, only the support pages of the panel fail.
- **Account deletion.** The service binds its own queue to the exchange on which the API already
  publishes `user.purged`, and takes the schema from `@bitrate/notification-contracts`. The API
  needs no new event and no second outbox.
- **Telegram.** Incoming updates and outgoing messages are RabbitMQ messages inside the service.
  - The webhook answers 200 only after the broker confirmed the update. Otherwise it fails, and
    Telegram delivers the update again.
  - A handled update id is stored, so a repeat never runs, or pays for, the model twice.
  - An operator's reply and its Telegram message are written in one transaction through an outbox.
- **Schedules.** Knowledge ingest (at start, then every 15 minutes) and retention (every 6 hours)
  run on `@nestjs/schedule` under a lease in PostgreSQL. Both are idempotent.
- **Tooling.** ESM and Vitest, as in ADR-0090. `@bitrate/support-core` is imported directly; the
  API's dynamic-import shim for it goes away.

### Cutover

The support chat is paused for a few minutes; there is no double write.

1. Release the service with its database, broker queues and internal port, without public traffic.
   Its queue exists from now on, so no `user.purged` is lost.
2. Pause: the edge answers 503 for `/v1/support/*`. Telegram keeps the updates and repeats them.
   Let the API's Telegram queue drain.
3. Stop the service's consumers, copy the three tables and the month's AI spend, compare row
   counts, then start the consumers. Purges queued meanwhile are applied to the copied rows.
4. Switch the edge and the operator API to the service, check a web, a Telegram and an operator
   conversation, and end the pause.

Until the pause ends, going back means restoring the route. After it, conversations written to the
service have to be copied back first. The API's support code, queues and tables are removed one
release later.

## Consequences

- The assistant is released and rolled back without the API, and its failures stay in the chat.
- The single node runs another PostgreSQL and another Node process. Free memory is measured before
  the release; without room for both, the cutover waits.
- Backups cover a third database. A restore of one of them can leave conversations of a user who no
  longer exists; retention removes them within 90 days.
- A sign-out, ban or deletion reaches support when the access token expires, 5 minutes by default.
- `support-service` depends on a package named after notifications for one event. A second shared
  event is the moment to give common events their own package.
- ADR-0060's ownership map loses the support models when the tables leave the API.
- Out of scope: WhatsApp and Instagram, changes to the assistant's answers, and EdDSA.

## Alternatives considered

- **EdDSA together with this extraction** — it changes every sign-in in the same release as the
  chat's move. Deferred by the owner.
- **Redis for locks and limits** — works, but needs an ACL user and makes the chat depend on the
  API's cache for a few short-lived rows.
- **A staged switch with double writes**, as for notifications — no pause, but two writers for a
  conversation that is read back while it is written. Not worth it for a few minutes of support.
- **Operators call the service directly** — the service would need staff sessions and permissions,
  which live in the API.
