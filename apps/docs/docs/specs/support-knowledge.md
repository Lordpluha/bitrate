---
title: Support assistant knowledge base
draft: true
---

# Support assistant knowledge base: behavior and implementation

> Status: **planned**. Decisions confirmed in chat with the product owner on 2026-12-10.
> Nothing implemented yet. Architecture: [ADR-0074](../architecture/0074-support-assistant-core-and-channels.md),
> [ADR-0075](../architecture/0075-qdrant-for-support-knowledge.md).

`draft: true` keeps this page out of the docs site and out of the assistant's own index.

## Goal and boundaries

The support assistant (web chat and the Telegram bot) should answer any user question that
the help articles and published legal texts cover, in English, Ukrainian and Polish, and
hand everything else to an operator. The knowledge must be indexed once per release, not
reread per question, and an unchanged release must not spend anything on embeddings.

The Telegram bot stays a **contact portal**: questions about Bitrate, policies and a path
to a person. Account actions (playlists, liked tracks, profile) belong to a future in-app
assistant with tools scoped to the signed-in user. That assistant is **out of scope** here.

Affected workspaces: `apps/api` (support knowledge), `apps/docs` (help articles, ADR note),
`apps/admin` (knowledge gaps view), `packages/support-core` (answer outcome).

Out of scope: training or hosting our own model; giving the assistant database access;
account linking in Telegram; developer docs as user knowledge; a developer assistant.

## What already works (origin/develop, 2026-12-10)

| Piece | Where | Behaviour |
|---|---|---|
| Sources baked per release | `apps/api/Dockerfile` | The image copies `apps/docs/docs` to `SUPPORT_KNOWLEDGE_DIR` |
| Idempotent ingest | `knowledge/knowledge-ingest.service.ts` | Collection name = hash of sources + embedding model + ingest format. Same hash → no embedding at all |
| Rebuild without downtime | `knowledge/qdrant-knowledge-store.ts` | New collection, alias swap, old collections dropped |
| Schedule | `knowledge/knowledge-ingest.scheduler.ts` | One ingest at start, then every 15 minutes (cheap when unchanged) |
| Retrieval per question | `support-core/src/agent/search-knowledge.ts` | Embed the question only, top 4 chunks (≤1200 chars) above score 0.35, user locale first |
| Chunking | `support-core/src/knowledge/chunk-knowledge-document.ts` | By heading and paragraph, title prefixed |

The model never reads the whole documentation. Per answer it receives about four chunks.

### Measured size of `apps/docs/docs` (2026-12-10)

| Folder | Files | ≈ Tokens | Audience |
|---|---|---|---|
| `help/` | 13 | 3,100 | users (3 topics × 3 locales) |
| `legal/` (2 allowlisted) | 7 | 8,000 | users |
| `architecture/` | 85 | 119,000 | developers |
| `specs/`, `strategy/`, `infrastructure/` | 36 | 89,000 | developers |
| `getting-started/`, `guides/`, other | 34 | 55,000 | developers |
| **Total** | 180 | **274,000** | |

A full re-embed of everything with `text-embedding-3-small` costs well under one cent.
Embedding cost is not the problem.

### The gaps

1. Since #710 the index holds the whole docs site. About 96 % of it is developer material
   (ADRs, infrastructure, strategy), which crowds out user answers. Seen in a local test on
   2026-12-11: asked twice how to delete an account, the bot first answered correctly from
   the help article (social-only accounts confirm with their username, as the web player
   does), then "corrected" itself from the outdated account-deletion spec ("a confirmation
   word") and cited developer pages ("Authentication", the deletion spec) as sources.
2. User-facing help covers three topics: talking to a person, deleting an account, your data.
3. No measurement of answer quality: nobody checks that a question finds the right article.
4. Questions the assistant could not answer are not collected anywhere.
5. Any source change re-embeds every chunk, not just the changed ones.

## Observable behavior and contracts

### Knowledge sources

- The index holds **help articles** (`help/<audience>/<locale>/<slug>.md`) and the
  **allowlisted published legal texts** (`LEGAL_KNOWLEDGE_SOURCES`). Docs-site pages outside
  `help/` and `legal/` are not indexed.
- Article format and writing rules stay as in [`help/README.md`](../help/README.md): one
  question per article, three locales with the same facts, only what the product does today.
- The narrowing ships **together with** the first batch of new articles, never before it.

### Help articles, first batch

Agreed with the owner on 2026-12-11 (D10), checked against the code before writing:

| Audience | Slug | Topic |
|---|---|---|
| all | `sign-in` | Signing up and signing in: email and password, email confirmation, Google and Facebook (the only active social providers) |
| all | `password-and-two-factor` | Forgotten password and two-step verification |
| all | `interface-language` | Changing the interface language (en, uk, pl) |
| listener | `player-and-queue` | The player, the queue and continuing on another device (Bitrate Connect) |
| listener | `likes-and-playlists` | Liked songs, the library and playlists |
| listener | `is-bitrate-free` | Bitrate is free today; there are no payments |
| listener | `history-and-recommendations` | Recently played, listening stats and recommendations |
| listener | `friends-and-activity` | Friends, friend requests and the activity feed |
| listener | `report-content` | Reporting a track, album, artist or user |
| artist | `artist-profile` | Creating an artist account and editing the profile |
| artist | `upload-a-release` | Preparing a release: audio, cover, metadata, genres |
| artist | `release-review` | Submitting for review and a release sent back |
| artist | `publish-a-release` | Publishing now or as a premiere, unpublishing; other stores not connected |
| artist | `change-a-live-release` | Changing a published release through a new review |

Already present: `talk-to-a-person` (all), `delete-account` (listener, artist), `your-data`
(listener). Facts come from the current code and UI, and UI labels from each locale's
messages. Planned features are not described.

#### Later

- **Telegram audience** (owner, 2026-12-12): Telegram conversations are created as
  `listener` (`support-conversations.service.ts`), so artist articles are never found there.
  Planned as a separate small change: search both audiences in Telegram, answer in full
  with source links, and ask "listener or artist?" when the two audiences' articles
  disagree. Two separate bots were considered and not chosen. *Changed by the owner on
  2026-12-13: no question back; when the articles disagree, one reply has a short part for
  listeners and one for artists. Implemented in `support-core` for every messenger channel
  (branch `fix/support-messenger-audiences`).*

- **AI promotion** (artist): promotion plans and posts in the artist workspace. Deferred by
  D11 until `PROMOTION_AI_ENABLED` is on in production; then write `promotion` in all three
  locales and add eval questions for it.

### Evaluation set

- A file of questions in all three locales, each with the slug of the article that must
  answer it, plus a few questions that must find **nothing** (off-topic, developer topics).
- A script embeds the sources and the questions with the configured embedding model and
  checks retrieval only, in memory, without Qdrant and without the chat model.
- Pass: the expected article is in the top 4 above the relevance threshold for at least
  90 % of the questions, and no off-topic question returns a hit.
- It needs `OPENAI_API_KEY`, so it is not part of the unit tests. It runs locally on demand,
  with the key of whoever runs it, before merging a change to `apps/docs/docs/help/**`,
  `apps/docs/docs/legal/**`, the question file or the knowledge code (D12, replacing D7).
  There is no CI job. One run costs a fraction of a cent.

### Knowledge gaps in the support inbox

- Each assistant reply stores its outcome: `answered` with or without sources, `fallback`
  ("I could not find an answer") or `handed-off`.
- The admin support section gets a **Knowledge gaps** view: user messages whose reply was
  `fallback`, `handed-off` or `answered` without sources, newest first, filterable by
  channel, audience and locale, linking to the conversation.
- No new kind of personal data: the messages are already stored and follow the existing
  90-day retention. The view is read-only.

### Incremental embedding

- Each indexed chunk carries a content hash. On rebuild, chunks whose hash and embedding
  model match a point in the current collection reuse its vector; only new or changed
  chunks are embedded.
- When the current collection is gone (Qdrant on `emptyDir` after a pod restart), the
  rebuild embeds everything, as today. This is accepted: it costs fractions of a cent.

## Acceptance and evidence

| ID | Observable criterion | Verification | Result |
|---|---|---|---|
| AC-1 | The index contains only help articles and allowlisted legal texts | Unit test of `readKnowledgeFiles` on a fixture tree with a docs page | Passed locally (2026-12-11) |
| AC-2 | The first batch of help articles exists in en, uk and pl with identical facts | Review by the owner; `parseHelpArticle` accepts every file (it rejects bad front matter) | Written; every file parses (the eval builds all chunks); checked against the code and reviewed by the owner (2026-12-12) |
| AC-3 | The evaluation set passes: ≥ 90 % expected hits, no hits for off-topic questions | Eval script output attached to the PR | Passed locally (2026-12-11): 98.6 % of 74, no off-topic hits |
| AC-4 | Every assistant reply stores its outcome | API unit/e2e test of a turn for each outcome | Pending |
| AC-5 | The admin Knowledge gaps view lists unanswered questions with filters | Admin unit tests; manual check in the admin | Pending |
| AC-6 | Changing one article embeds only its chunks; unchanged sources embed nothing | Unit test of the ingest with a fake embedder counting inputs | Pending |
| AC-7 | The assistant runs in production: ingest logged, webhook registered, bot answers | Checklist in "Bringing it online" | Pending |

## Decisions and approval

Confirmed by the owner in chat on 2026-12-10:

- **D1.** The assistant answers users from help articles and legal texts only; developer
  docs are removed from the index (option *a*).
- **D2.** Incremental embedding is built, with the lowest priority.
- **D3.** An evaluation set measures retrieval quality.
- **D4.** Questions without an answer are collected for the team in the admin.
- **D5.** This spec lives in `apps/docs/docs/specs/`, in English, with `draft: true`; a short
  README beside the bot code links here.
- **D6.** A help-articles stage is added; the narrowing ships together with it.
- Telegram stays a contact portal; smart account features go to a future in-app assistant
  with user-scoped tools, never direct database access.

Confirmed by the owner in chat on 2026-12-10, settling the former open questions:

- **D7** (was O1). The eval runs in CI on pull requests that change help articles, legal
  sources, the question file or the knowledge code, with `OPENAI_API_KEY` as a repository
  secret. It also runs locally on demand. *Replaced by D12 on 2026-12-12.*
- **D8** (was O2). ADR-0075 promised an on-demand ingest from the operator panel, which does
  not exist. No button for now: ADR-0075 got a dated note (2026-12-10) saying so and how to
  refresh the index instead. A button can be planned later as a separate task.

Confirmed by the owner in chat on 2026-12-11:

- **D9.** Languages stay as they are: a Telegram user whose app language is not uk or pl gets
  the fixed texts (welcome, handoff) in English, while the model answers in the language of
  the question. Revisit only if users complain.
- **D10.** The first batch is the 14 topics in "Help articles, first batch", all in one go.
  The pricing article says plainly that Bitrate is free today and has no payments.
- **D11.** The AI promotion article is **deferred** (see "Later" below): the feature runs
  only when `PROMOTION_AI_ENABLED` is on, which production may not have.

Confirmed by the owner in chat on 2026-12-12:

- **D12** (replaces D7). No CI job and no `OPENAI_API_KEY` repository secret: the project
  key must not pay for runs started by other contributors. Whoever changes help articles,
  legal sources, the question file or the knowledge code runs `support:eval` locally with
  their own key and attaches the output to the pull request.

No open questions remain.

## Implementation plan

Each stage is one PR. Logic changes follow TDD (failing test → change → green).

### Stage 1: help articles, narrowing, evaluation (D1, D3, D6)

1. Agree the article list with the owner; write the en articles from the current code and
   UI, then uk and pl.
2. `apps/api/src/modules/support/knowledge/read-knowledge-files.ts`: stop reading docs
   pages; drop `to-docs-page.ts` and its tests if nothing else uses them; bump
   `INGEST_FORMAT_VERSION`.
3. `apps/api/Dockerfile`: copy only `help/` and the allowlisted legal files again.
4. Eval: `apps/api/src/modules/support/knowledge/evaluation/knowledge-eval-questions.json`
   and `pnpm --filter @bitrate/api support:eval`, which reads `OPENAI_API_KEY` from the
   environment or `apps/api/.env`.
5. ~~CI (D7): a workflow job that runs the eval.~~ Dropped by D12: the eval runs locally
   only.
6. ADR-0075: add a dated note that the docs-site sources were removed (do not rewrite the
   2026-12-06 or 2026-12-10 notes).
7. Checks: `pnpm --filter @bitrate/api test:unit -- --maxWorkers=2` for the knowledge
   module, the eval script, Biome on edited files.

### Stage 2: knowledge gaps (D4)

1. `packages/support-core`: the `done` event already carries `outcome` and `grounded`; keep
   them as the contract.
2. Prisma: add the outcome to `SupportMessage` (migration with `prisma migrate deploy`
   locally, never `migrate dev`); `prisma-support-turn.store.ts` writes it.
3. API: an admin endpoint listing gaps with filters and pagination (thin controller,
   Swagger decorators in `decorators/`), regenerate `packages/contracts`.
4. `apps/admin`: the Knowledge gaps page in the support section.
5. Checks: API unit tests for the store and endpoint, admin unit tests, contracts check.

### Stage 3: incremental embedding (D2)

1. Payload gets `contentHash` (sha256 of chunk text + embedding model); bump the format
   version.
2. `KnowledgeStore` gains a read of existing hashes and vectors from the current
   collection; `KnowledgeIngestService` embeds only the missing chunks.
3. Checks: ingest unit test with a counting fake embedder (AC-6).

## Bringing it online

Production runs on k3s (`DEPLOY_RUNTIME=k8s`, namespace `bitrate`). The deploy workflow
(`.github/workflows/deploy_reusable.yml`) takes the values from the GitHub environment
`production`.

### 1. Secrets and variables (GitHub → Settings → Environments → production)

| Name | Kind | Needed for | Without it |
|---|---|---|---|
| `QDRANT_API_KEY` | secret | Qdrant access, ≥ 24 characters (`openssl rand -base64 32`) | Deploy fails its check |
| `OPENAI_API_KEY` | secret | Embeddings for the index and each question | Ingest is skipped, search is empty |
| `ANTHROPIC_API_KEY` | secret | The chat model (Haiku 5.5 by default) | Every conversation goes to an operator |
| `TELEGRAM_BOT_TOKEN` | secret | The bot, from @BotFather | Webhook answers 404 |
| `TELEGRAM_WEBHOOK_SECRET` | secret | 16–256 of `A-Z a-z 0-9 _ -` | Webhook answers 404 |
| `SUPPORT_MONTHLY_BUDGET_USD` | variable | Monthly model spend, default 10 | Default applies |

The two Telegram values are all or nothing; the deploy check rejects one without the other.

### 2. Deploy

Run the normal production deploy. On start the API enqueues the ingest.

### 3. Check the index

```bash
kubectl -n bitrate logs deploy/api | grep -i "support knowledge"
# expected: "Support knowledge rebuilt: N sources, M chunks"
# or, if nothing changed since the last start, no rebuild line and no error
```

"Support knowledge ingest skipped: QDRANT_URL or OPENAI_API_KEY is not set" means step 1 is
incomplete.

There is no re-index button (D8). The ingest runs at every API start and every 15 minutes,
so a deploy with changed articles updates the index by itself. To force one sooner, restart
the API: `kubectl -n bitrate rollout restart deploy/api`.

### 4. Register the Telegram webhook (once per bot or secret change)

Run it from your machine; keep the token out of shell history (leading space or a prompt).

```bash
curl -F url=https://api.bitrate.me/api/v1/support/telegram/webhook \
     -F secret_token="$TELEGRAM_WEBHOOK_SECRET" \
     "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook"

curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/getWebhookInfo"
# url set, pending_update_count low, no last_error_message
```

### 5. Smoke test

- `curl -s -o /dev/null -w '%{http_code}\n' -X POST https://api.bitrate.me/api/v1/support/telegram/webhook`
  → `401` means the bot is on (no secret sent); `404` means the Telegram secrets are missing.
- In Telegram: `/start` → greeting; a help question → answer with a source link; "I want a
  person" → handoff text, and the conversation appears in the admin support inbox; a reply
  from the inbox arrives in Telegram.
- In the web chat on bitrate.me: the same question gets the same kind of answer.

### Locally

1. `task infra:up` starts Qdrant with the rest of the stack.
2. In `apps/api/.env` set `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` (see `.env.example`);
   the API reads `apps/docs/docs` directly.
3. For Telegram use a **separate test bot**: one bot has one webhook, and pointing the
   production bot at your machine takes it offline. Expose the API with a tunnel
   (for example `cloudflared tunnel --url http://localhost:<api port>`) and run `setWebhook`
   with the tunnel URL and the test bot's token.
