# Architecture decision records

This directory records stable architectural decisions for the Bitrate monorepo.
ADRs explain why the repository uses a pattern; `CLAUDE.md` and `.claude/rules/` explain
how to apply it day to day.

| ADR | Decision |
|---|---|
| [0001](./0001-monorepo-build-runtime.md) | Turborepo + pnpm multi-runtime monorepo |
| [0002](./0002-web-player-feature-sliced-design.md) | Feature-Sliced Design for web-player |
| [0003](./0003-nextjs-app-router.md) | Next.js App Router |
| [0004](./0004-openapi-data-layer.md) | OpenAPI-first client and TanStack Query |
| [0005](./0005-client-state-zustand.md) | Zustand target for client state |
| [0006](./0006-ui-react-tokens-shadcn.md) | Shared UI package, tokens, Base UI, shadcn methodology |
| [0007](./0007-forms-react-hook-form-zod.md) | React Hook Form + Zod |
| [0008](./0008-agent-layer.md) | Repository-owned AI agent layer |
| [0009](./0009-shadcn-compositions.md) | shadcn produces package-owned compositions |
| [0010](./0010-next-routes-as-adapters.md) | App Router files stay thin; views own screens |
| [0011](./0011-retire-apps-web.md) | Retire apps/web in favor of apps/web-player |
| [0012](./0012-ticket-driven-agent-commands.md) | Ticket-driven agent commands, GitHub Projects, and Obsidian sync |
| [0013](./0013-docs-sync.md) | apps/docs vs .claude — ownership boundary and drift detection |
| [0014](./0014-obsidian-storage-scope.md) | What in obsidian/ is committed vs local-only |
| [0015](./0015-graphify-obsidian-decoupled.md) | graphify and the obsidian/ vault are decoupled |
| [0016](./0016-live-github-queries.md) | Retire the obsidian/ ticket/board mirror for live GitHub queries |
| [0017](./0017-remove-obsidian-vault.md) | Remove the obsidian/ working-notes vault |
| [0018](./0018-consolidate-agents-into-claude.md) | Consolidate `.agents/`/`AGENTS.md` into `.claude/` only |
| [0019](./0019-remove-obsidian-export-convenience.md) | Remove the `graphify:obsidian` convenience wrapper |
| [0020](./0020-cmaf-range-mse-playback.md) | Single-file CMAF + Range index + MSE for audio playback |
| [0021](./0021-default-agent-dispatch.md) | Mandatory dispatch (superseded by ADR-0040) |
| [0022](./0022-app-scoped-agent-roster.md) | App-scoped developer agents, unattended `/br-auto` pipeline, retire `br-ticket` |
| [0023](./0023-tokens-into-ui-react.md) | Hand-write the design tokens as CSS; retire the token generator |
| [0024](./0024-rebrand-to-bitrate.md) | Rebrand the project from spotify-clone to Bitrate |
| [0025](./0025-remove-admin-panel.md) | Remove the Kottster admin panel |
| [0026](./0026-pnpm-11-settings-in-workspace-yaml.md) | pnpm 11; `pnpm-workspace.yaml` is the only home for pnpm settings |
| [0027](./0027-deploy-by-pulling-ci-images.md) | Deploy by pulling CI-built images; production configuration lives in GitHub |
| [0028](./0028-split-brand-foundation.md) | Split the brand foundation into one page per decision |
| [0029](./0029-release-pr-merged-by-a-human.md) | Release by a pull request a human merges; the tag is the derived product version |
| [0030](./0030-remove-performance-testing.md) | Remove the performance testing suite |
| [0031](./0031-expand-docs-sync-scope.md) | Expand `/br-sync-docs` to root onboarding docs and `.claude/` self-consistency |
| [0032](./0032-artist-first.md) | Bitrate is artist-first; the listening surface supports it |
| [0033](./0033-off-host-backups-and-object-storage.md) | Backups leave the host and are restore-rehearsed; audio moves to object storage |
| [0034](./0034-artists-portal-on-tanstack-start.md) | The artists portal runs on TanStack Start, not Next.js |
| [0035](./0035-admin-panel-on-angular.md) | The operator panel returns, on Angular, with its own data layer |
| [0036](./0036-admin-clean-architecture.md) | The operator panel is layered as clean architecture |
| [0037](./0037-br-manager-owns-tracker-state.md) | `br-manager` owns tracker state beside `br-worker` |
| [0038](./0038-operator-permissions-roles-as-templates.md) | Operators hold permissions; roles are templates |
| [0039](./0039-player-as-svelte-custom-element-package.md) | The player becomes a Svelte custom-element package |
| [0040](./0040-context-and-delegation-budget.md) | Scoped instructions, task-based delegation and routine Sonnet defaults |
| [0041](./0041-grill-me-before-large-tasks.md) | Required grill-me interview and confirmed plan before large tasks |
| [0042](./0042-hooks-and-on-demand-workflows.md) | One-operation hook approvals, scoped formatting and on-demand verification/review/TDD |
| [0043](./0043-admin-server-load-metrics.md) | Server/API load metrics in the admin panel (superseded by ADR-0044) |
| [0044](./0044-observability-stack-prometheus-grafana.md) | Prometheus + Grafana observability stack, preprod-only (proposed) |
| [0045](./0045-scoped-instructions-and-bounded-execution.md) | Scoped rules, canonical specs and serialized verification |
| [0046](./0046-loki-log-aggregation.md) | Loki log aggregation, added to the ADR-0044 observability stack |
| [0047](./0047-tailwind-tokens-into-own-package.md) | Design-token CSS moves out of ui-react into `packages/tailwind` |
| [0048](./0048-pnpm-12-and-explicit-build-policy.md) | pnpm 12.7.0, settings in `pnpm-workspace.yaml`, explicit `allowBuilds` policy |
| [0049](./0049-transcode-worker-process-boundary.md) | Transcode worker process boundary, provider list and `ConvertAudioJob` contract |
| [0050](./0050-seaweedfs-object-storage-for-audio.md) | SeaweedFS single-node internal object storage for audio; spike results; accepted no-backup risk (production superseded by ADR-0072) |
| [0051](./0051-operator-panel-resource-coverage.md) | Operator panel resource coverage: ranked pages, take-down and restore convention, session revocation, MODERATOR template rule |
| [0052](./0052-artist-release-workspace-foundation.md) | Artist release workspace, credits and splits; single-owner MVP boundary |
| [0053](./0053-private-artist-music-catalogue.md) | Private artist recordings, owner-constrained release links and database-backed Music catalogue |
| [0054](./0054-owned-release-draft-editing.md) | Draft title/type editing with atomic ownership/lifecycle/version checks |
| [0055](./0055-owned-release-workspace-view.md) | Addressable owned workspace with bounded active recordings, schedule and credited participants |
| [0056](./0056-owned-release-schedule-editing.md) | Planned UTC timing edits with the existing atomic draft owner/version guard |
| [0057](./0057-owned-release-contributor-addition.md) | Adding participant credits with unique roles and transactional draft version checks |
| [0058](./0058-owned-release-contributor-editing.md) | Correcting participant names/roles while preserving identity, account links and splits |
| [0059](./0059-release-rights-and-review-submission.md) | Rights confirmation, splits, optional UPC/ISRC, readiness and review submission/withdrawal |
| [0060](./0060-api-data-write-ownership.md) | API Prisma write ownership per module, enforced by an oxlint JS plugin with a shrinking baseline |
| [0061](./0061-shared-account-auth-core.md) | Shared login, lockout, session, recovery-token, 2FA and guard core for listeners and artists; no account merge |
| [0062](./0062-release-publishing-and-track-visibility.md) | Release publishing state machine, all-or-nothing go-live and `publishedAt` visibility for tracks and albums |
| [0063](./0063-player-variants-and-part-elements.md) | Player `chrome` variants and public part elements composed through the Context Protocol |
| [0064](./0064-player-owns-streaming-and-prefetch.md) | The player element owns streaming, prefetch and mirrors; hosts keep the queue and supply a legacy HLS adapter |
| [0065](./0065-single-cmaf-aac-delivery-format.md) | One stored audio format: CMAF AAC with 10-second fragments over HTTP Range; legacy Opus/HLS removed |
| [0066](./0066-music-only-product-boundary.md) | Bitrate is music-only; podcasts and audiobooks are separate products and the podcast vertical is removed |
| [0067](./0067-playback-sessions.md) | Playback sessions: a signed token per play on every rendition request, a ~10-second exact cap, real-time pacing |
| [0068](./0068-operator-api-process.md) | The operator API runs as its own process with its own contract, served from the admin panel's host with host-only staff cookies |
| [0069](./0069-gsap-web-animation-standard.md) | GSAP is the only JavaScript animation library on web surfaces; CSS keeps hover, press and Base UI enter or exit |
| [0070](./0070-artist-workspace-routes.md) | Every artist-only API route is under `/artists/`: the workspace under `/artists/me`, sign-in under `/artists/auth` |
| [0071](./0071-reviewed-changes-to-published-releases.md) | Published releases change only through reviewed change requests, decided per change |
| [0072](./0072-cloudflare-r2-production-storage-and-backups.md) | Production audio in Cloudflare R2; off-site backups (database every 6 h, audio daily) to a second R2 bucket with a separate token |
| [0074](./0074-support-assistant-core-and-channels.md) | One framework-free support assistant core hosted by the API; web over SSE, messengers through webhook adapters and the worker; provider-agnostic models |
| [0075](./0075-qdrant-for-support-knowledge.md) | The support knowledge index lives in Qdrant as rebuildable derived data; recommendation vectors stay in pgvector |
| [0076](./0076-ai-provider-boundary.md) | AI promotion calls models through the AI SDK as in ADR-0074, routed by task from configuration, providers under a DPA with no training, every call accounted in `AiUsage` (proposed) |
| [0077](./0077-cmaf-content-encryption.md) | CMAF `cbcs` encryption with one key per track, released only against a live play session; clear-key first, multi-DRM later |
| [0078](./0078-listener-wide-playback-pacing.md) | A listener-wide bucket of two real-time streams across tracks, per-user session throttling, and pacing in memory while Redis is down |
| [0079](./0079-rendition-caching-and-abuse-signals.md) | Rendition bytes are `no-store`; distinct tracks per listener in 10 minutes are reported at 40 and refused at 120 |
| [0080](./0080-pgvector-in-postgres.md) | Recommendation vectors live in the existing PostgreSQL through pgvector, on our own alpine image; no separate vector store |
| [0081](./0081-single-node-k3s-production.md) | Production on single-node k3s: kustomize overlays, the compose nginx as edge, Secrets from the GitHub environment, SSH deploys switched by `DEPLOY_RUNTIME` |
| [0082](./0082-production-monitoring.md) | Production monitoring in the cluster: Prometheus, Loki on R2, Grafana behind its own Cloudflare tunnel and Access |
| [0083](./0083-mutation-testing.md) | Mutation testing with Stryker: an 80% minimum on the changed lines of a pull request and on each workspace touched on `develop` |
| [0084](./0084-co-listening-item-similarity.md) | Stage-2 recommendations: item-to-item co-listening similarity rebuilt nightly in the API, served from weighted sources behind `RECOMMENDATIONS_ENGINE` |
| [0085](./0085-independent-services-support-first.md) | Independent services as workspace packages with their own PostgreSQL, events and edge routes; support first, shared HS256 verification for now, operator routes proxied by the operator API |
| [0086](./0086-rabbitmq-replaces-bullmq.md) | RabbitMQ 4.4 quorum queues replace BullMQ; at-least-once delivery with outbox and idempotent consumers; schedules on `@nestjs/schedule` + `@nestjs/locks`; support's queues first, the rest queue by queue |
| [0087](./0087-music-video-clips-as-track-attachments.md) | Music video clips are attachments of a track: YouTube links or uploaded CMAF clips, no video product |
| [0088](./0088-karaoke-audio-variants.md) | Karaoke audio as server-mixed variants (Original / Guide / Instrumental); stems from the artist or ML separation in `apps/ml` |
| [0089](./0089-notifications-service-boundary.md) | Notifications as the second deliberate service boundary: self-contained events, then its own process; own data only on a trigger (Proposed) |
| [0090](./0090-notifications-service.md) | Notifications as the first extracted service: own database, self-contained events through an outbox in the API, staged production switch |
| [0091](./0091-support-chat-microfrontend.md) | The support chat as a microfrontend at `support.bitrate.me`, loaded by the web apps at runtime through MFECP |
| [0092](./0092-architecture-diagrams-as-synced-docs.md) | Architecture diagrams name their source files and last verified commit; `/br-sync-docs` compares and updates them |

The [architecture diagrams](./diagrams/README.md) show the current system by topic.

Create new records from [`template.md`](./template.md). Accepted decisions are changed by
a superseding ADR rather than silently rewriting history.

The [release diagrams and demo guide](./artist-release-diagram.md) describe the implemented
workspace, database relationships and the boundary with future publication/delivery work.
