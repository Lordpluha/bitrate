# @bitrate/api

## 4.5.0

### Minor Changes

- e4f9cb5: Updated the Privacy Policy (effective 30 December 2026): the promotion profile it describes now includes whether an artist writes about themselves in the feminine, masculine or neutral form. `LEGAL_VERSION` is now `2026-12-30`, so every account accepts the revised documents again at its next sign-in.
- 3eeeda8: Artists can say in the promotion profile how they write about themselves (feminine, masculine or neutral), and Ukrainian and Polish translations of their posts follow it. These translations now use Claude Sonnet 5.5 by default.
- 3bbb60b: Tracks published before encryption could be encrypted without taking them off the catalogue:
  `POST /admin/tracks/reencrypt` queued a batch of them, and each job kept its track `READY`,
  wrote a generation folder of its own, swapped it in through the usual publish and then removed the
  old files. A failed re-encryption left the track playing its previous files. Tracks that could not
  be queued no longer held back the ones behind them, `GET /admin/tracks/reencrypt` counted what was
  left, and the admin catalog got an "Encrypt old tracks" button for operators with
  `tracks:reprocess`.
- 7e99d76: The support assistant answered only from help articles and the published legal texts again. Fourteen new help articles in English, Ukrainian and Polish covered signing up and logging in, passwords and two-factor authentication, the interface language, the player and queue, playlists, pricing, history and recommendations, friends, reporting content, and for artists the profile, uploading, review, publishing and changing a live release. The developer pages of docs.bitrate.me, indexed since the previous change, were dropped from the index and from the API image, because the assistant cited internal and outdated pages over the help articles. `pnpm --filter @bitrate/api support:eval` checked retrieval against a question set in all three languages, and `@bitrate/support-core` exported `searchKnowledge` for it.
- 07fe3ab: Every support assistant reply stored its outcome: answered from sources, answered without sources, or handed to an operator. The operator API listed the questions the assistant could not answer from the help articles at `GET /v1/admin/support/knowledge-gaps`, newest first, filterable by channel, audience and locale, with the user's question and the assistant's reply.

### Patch Changes

- 0164094: AI promotion no longer accepts a translation left in English. Drafts are asked not to guess the artist's gender, repeat their example posts or invent the story of a release, and a retry now says what was wrong with a translation.
- 11c2ba5: AI post drafts now read the release's type and genres and the artist's audience and goal, are asked for one concrete detail and a different angle per channel instead of stock phrases, and are sent back when they are not in English.
- Updated dependencies [7e99d76]
- Updated dependencies [ee2cb4f]
  - @bitrate/support-core@0.5.0

## 4.4.0

### Minor Changes

- fef2242: Notifications now come only from the notifications service. The API no longer answers `/v1/me/notifications*` and no longer stores notifications itself: clients reach the service at the same address through the edge. The contracts include the service's routes, so client types stay the same.

### Patch Changes

- 8ea2443: The admin seed guard recognised a local IPv6 database (`[::1]`) again. The release audio upload rejected MIME types named after object properties such as `constructor`. A slowed-down track stream stopped waiting as soon as the listener disconnected.
- 9f6138e: The support assistant now uses Anthropic prompt caching. The system prompt with the tools, and the conversation up to the latest user message, are cached for five minutes. The answer step of a turn and the next message of the chat read them back at a tenth of the input price. Token usage reports cache reads and writes, and the API's monthly budget prices them at their own rates.
- Updated dependencies [00a7fbf]
- Updated dependencies [9f6138e]
  - @bitrate/support-core@0.4.0

## 4.3.0

### Minor Changes

- 3c60cc4: Operators can now turn AI promotion on or off for an artist from the admin panel: the artist page
  shows an "AI promotion" tile with its status and, for operators with the new `artists:promotion`
  permission (administrators by default), a "Turn on / Turn off AI promotion" button. The API adds
  `PATCH /admin/artists/:id/promotion` and `promotionEnabled` on admin artist responses; the change is
  audited and takes effect on the artist's next request.
- 819662c: Recommendations were served from co-listening: new similar-tracks and radio endpoints, and with `RECOMMENDATIONS_ENGINE=co-listening` the feed's "Made For You" and related artists. Every recommended track carried the reason it was picked.
- fa5f6f4: Added Google and Facebook sign-in to the desktop app and the Android app. The sign-in runs in the system browser and comes back on `bitrate://auth/callback` with a one-time code: the API ends a start made with `client=native` and an S256 PKCE challenge there, keeps the code for a minute as a hash bound to that challenge, and opens the session only when the app posts the code with its verifier to the new `POST /auth/oauth/exchange` — so the cookies land in the app, with 2FA still asked for. Both apps ask for the documents first and say so when a button is used without them. The iOS build does not offer it yet, because App Store rules require Sign in with Apple next to it.
- e5993ab: Notifications are never lost any more: the API stores each one together with the follow, friend request or release that caused it and delivers it even after a restart. They can also be handed over to the new notifications service, which keeps them in its own database; the hand-over is off until an operator switches it on.
- bd4e1c3: The support assistant now also answers from the public documentation at docs.bitrate.me: applications, architecture, guides, infrastructure, packages, specs, strategy, brand and the rest. Each published page is indexed in English for listeners and artists alike and cited with its docs.bitrate.me link. Drafts and the legal drafts stay out.
- de8843c: Listeners could pick genres and artists they like after sign-up, or skip it, and recommendations used the picks at once. Impressions of and actions on recommended tracks were logged for click-through and save rates, and removed after 13 months.
- 4772958: Tracks that the same listeners play were found every night, as the base for personal recommendations.

### Patch Changes

- 91f3505: API and worker log lines now carry `trace_id` and `span_id` of the Sentry trace they were written in, so a line found in Loki can be opened as its trace in Sentry, and all lines of one request or queue job can be found by one id.
- Updated dependencies [d03f3ed]
- Updated dependencies [e5993ab]
- Updated dependencies [817e4fb]
  - @bitrate/support-core@0.3.0
  - @bitrate/notification-client@0.1.0

## 4.2.0

### Minor Changes

- c883212: Updated the Privacy Policy (effective 5 December 2026) for AI promotion. It now covers what promotion collects from artists who use it and why, Anthropic as its processor and what reaches Anthropic, that this data is kept while the artist account exists, and that AI-written plans and posts are only suggestions. `LEGAL_VERSION` is now `2026-12-05`, so every account accepts the revised documents again at its next sign-in.

### Patch Changes

- 6be821d: AI promotion no longer needs a Mistral key. Every `PROMOTION_MODEL_*_FALLBACK` now defaults to empty, so with `PROMOTION_AI_ENABLED=true` and only `ANTHROPIC_API_KEY` set the API starts, and each task runs on Claude without a fallback. Before, the Mistral fallbacks were on by default, and the API failed at startup without `MISTRAL_API_KEY`. Mistral can still be turned on by naming a `mistral:` model in `PROMOTION_MODEL_*_FALLBACK` and setting `MISTRAL_API_KEY`.

## 4.1.0

### Minor Changes

- 8a79315: The Privacy Policy described deleting a listener account in the app, and everyone was asked to accept the new version once.
- 7502a5d: Deleted listener accounts were now really deleted: 29 days after deactivation the account and its data were removed for good, while moderation reports, audit rows and proof of accepted documents stayed without a link to the person. Listeners could delete their own account and cancel that by signing in again, operators with `users:purge` could delete one at once, and audit rows were removed after 12 months.

### Patch Changes

- 25b08c7: The support assistant's knowledge index is now also checked every 15 minutes, not only when the API starts, so an index lost with a recreated Qdrant pod is rebuilt within minutes instead of at the next deploy. An unchanged index costs one alias lookup per check.

## 4.0.2

### Patch Changes

- ca03389: Upgraded `nestjs-zod` to 5.6.0 and served the OpenAPI document through its `cleanupOpenApiDoc`, replacing the local 5.5.0 patch for zod's `type: [x, "null"]` shorthand (BenLorantfy/nestjs-zod#473). The generated contracts keep every type; nullable fields regain the `uuid`, `date-time` and `uri` formats the patch dropped.

## 4.0.1

### Patch Changes

- 1437420: Pinned two transitive dependencies to their patched releases: `engine.io` 6.6.13 (GHSA-v775-f652-7rv6, a denial of service through an unhandled upgrade error), pulled in through NestJS's socket.io platform, and `cross-spawn` 7.1.2 (GHSA-ghv9-86vm-4v8m, command injection on Windows), pulled in through Docusaurus.

## 4.0.0

### Major Changes

- 7f7da3d: Public track responses stopped returning `audioUrl`, the master file's storage key. The Prisma
  client omitted the column from every query unless it was selected explicitly, so no listener or
  artist route could leak it, and `TrackEntity` in the public contract no longer listed it.

### Minor Changes

- 0322580: Added the foundation for AI artist promotion (ADR-0076). It is off until `PROMOTION_AI_ENABLED`
  is set.

  - **Models:** each task (`plan`, `copy`, `translate`, `check`) calls a `provider:model` from
    configuration through the Vercel AI SDK, with an optional fallback. Only Anthropic and
    Mistral are allowed, and startup fails when a routed model has no key or no price.
  - **Grounding:** generated text that states numbers, years, ranks, links, handles or
    achievements absent from the context is regenerated once, then rejected. Artist input with
    contact details can be detected before any model call.
  - **Usage and quotas:** every model call, including failed ones, is recorded in the new
    `AiUsage` table with its cost. Each artist has a monthly allowance
    (`PROMOTION_AI_MONTHLY_LIMIT_USD`, default $2); past it, generation answers 402
    `errors.promotion.ai_quota_exceeded`.
  - **Promotion profile and plans:** `GET`/`PUT /artists/me/promotion-profile`,
    `GET /artists/me/promotion/allowance`, and per release
    `POST …/releases/:releaseId/promotion/plans` (202, generated in the background),
    `GET …/plans/latest` and `PATCH …/promotion/steps/:stepId` (approve, edit, reject, done).
    Steps are dated from the release date, so moving the release moves the plan, and a new
    version keeps every step the artist approved, edited or finished.
  - **Post drafts and translations:** under `…/promotion/steps/:stepId`, `POST posts` writes one
    English master per channel in the background, `PATCH posts/:postId` edits it,
    `POST posts/:postId/translations` translates it into Ukrainian or Polish (names, links and
    hashtags kept), and `PATCH translations/:translationId` edits or rates a translation. A
    changed master makes its translations STALE; an edited translation is never overwritten.
  - **Import boundary:** `ai` and `@ai-sdk/*` may be imported only in
    `src/modules/promotion/ai/`, enforced by Biome.

- b66d7b4: With `PLAYBACK_KEY_ENCRYPTION_KEY` set, new track generations were encrypted with CENC `cbcs`
  under a per-track content key stored only wrapped, beside one unencrypted rendition of the lowest
  bitrate. The manifest marked each rendition's encryption, `?encrypted=1` selected the encrypted
  bytes, and `POST /tracks/:id/license` released the key as a ClearKey licence only for a live play
  session. Staff preview kept playing the clear rendition.
- a7c1301: Added optional grid coordinates to saved workspace tiles, with bounds validation and support for existing layouts without coordinates.
- 27e098a: Playback pacing now covered all of a listener's tracks together: they received no more than two
  real-time streams plus a 150-second burst, so opening many sessions in parallel stopped speeding
  up downloads. Opening play sessions was also throttled per user, and pacing continued in memory
  while Redis was unreachable instead of stopping.
- 2ffd983: Rendition responses stopped being cached (`Cache-Control: private, no-store`), so whole tracks no
  longer sat in the browser's disk cache. Opening play sessions now reported listeners who started
  more than 40 different tracks in ten minutes and refused new tracks with 429 at 120.
- fb0ad2e: Updated the Privacy Policy (effective 25 November 2026) for the support assistant: what support conversations collect and why, the session storage the web chat uses, Anthropic and OpenAI as processors, Telegram as a channel the user chooses, the 90-day retention, and that the assistant's answers are automated and a person is available on request. `LEGAL_VERSION` is now `2026-11-25`, so every account accepts the revised documents again at its next sign-in.
- 3027772: Closed the remaining API gaps of AI artist promotion.

  - **Per-artist access:** promotion routes answer 403 `errors.promotion.disabled` unless the
    deployment has `PROMOTION_AI_ENABLED` on and the artist's new `promotionEnabled` flag is set.
    `GET /artists/me/promotion/allowance` now says whether promotion is `enabled`.
  - **Regenerate one step:** `POST …/promotion/steps/:stepId/regenerate` with an optional hint
    rewrites a suggested step in the background. The step shows `regenerating`, and keeps its
    old text with a `regenerationFailure` when the job fails.
  - **Calendar:** `GET /artists/me/promotion/calendar` lists the dated steps of every release's
    latest plan, soonest first.
  - **Input moderation:** voice examples, the audience note and hints pass the cheap `check` task
    before a generation; refused text fails the plan or step with
    `errors.promotion.input_rejected`.
  - **Events:** plan generated, step approved, edited or rejected, post copied or exported, and
    translation edited or rated are recorded in the new `PromotionEvent` table with a schema
    version. `POST …/posts/:postId/actions` reports copy and download.

- 1010f0d: Added `GET /artists/:id/countdown` for the player's artist page: while an artist with promotion
  enabled has approved a countdown step of an unpublished release and its day has come, it returns
  that release's id, title, cover and release time; otherwise `countdown` is null. It never exposes
  tracks of the unpublished release.
- b648b78: The "New release" notification of a whole release now carries the artist's follower message
  from their promotion plan (`payload.artistMessage`, with `artistMessageAiGenerated` for the
  "Created with AI" marker). It is included only when the artist approved or edited the message
  before the release went live; otherwise the notification is unchanged.
- 25b185b: Listeners' finished plays could be reported through `POST /me/playback-events` (how long they listened, how the play ended and where it started), stored once per play and never during a private session. Listeners could mark tracks and artists "Not interested", which removed them from "Made For You", and exclude playlists, albums and tracks from their taste profile under `/me/taste`. Playback events older than 13 months were removed daily.
- c4b59b6: Artists can propose a new title, cover and recording titles for a published release. The release
  stays live with its current data while Bitrate staff approve or reject each change, and an
  approved change updates the release, its album and its catalogue tracks.
- 9efe8de: Added the support assistant's web chat (#571). Guests and signed-in listeners start a conversation with `POST /v1/support/conversations`; a guest gets a token, stored only as a hash. `POST /v1/support/conversations/:id/messages` streams the reply as Server-Sent Events, and `GET /v1/support/conversations/:id` returns the history. Each turn answers from the knowledge base with Claude Haiku 5.5 at low effort, or hands the conversation to an operator and opens a ticket. The handoff also happens when the assistant is not configured, when the $10 monthly budget (`SUPPORT_MONTHLY_BUDGET_USD`) is spent, when a conversation has used its token allowance, or when the model fails. Conversations are deleted 90 days after their last message.
- 1861547: Added the support assistant's knowledge index (#570). On start the API indexes the bundled help articles and the published legal texts into Qdrant, when `QDRANT_URL` and `OPENAI_API_KEY` are set. It rebuilds a collection only when the sources or the embedding model changed, and swaps the search alias without downtime.
- cb0f4d7: Added the support inbox for operators. The admin API lists the conversations the assistant handed to a person (filtered by ticket status, channel and audience), opens one with its history, sends an operator reply and resolves the ticket, under the new `support:read` and `support:reply` permissions (also in the moderator template). The admin panel has a Support section with the inbox and a conversation page, in English and Ukrainian, with loading, empty, error and not-found states; operators without `support:reply` see the conversation read-only.
- 9535870: Added the support assistant in Telegram. The webhook (`/api/v1/support/telegram/webhook`, off until `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` are set) checks Telegram's secret token, queues each private text message once by its update id and answers at once; the API process runs the same turn as the web chat and sends the answer as Telegram HTML with its sources, split within Telegram's limit. Each chat is one anonymous listener conversation in the user's language, limited to 20 messages a minute with a one-time notice, and `/start` gets a greeting. Operator replies from the support inbox reach Telegram users through the same queue. The support core gains the welcome and rate-limit notices in English, Ukrainian and Polish.
- 46ee2f8: Made the Google and Facebook sign-in buttons work end to end. A social sign-in now links the provider to an existing account with the same, already verified email instead of refusing it, and still asks for the 2FA code when the account has it on. Every failure — a cancelled consent screen, a provider that is not configured yet, a missing or unverified email, an unverified existing account — returns the browser to the login page with an error code that both web apps explain in English, Ukrainian and Polish, instead of leaving it on a raw JSON response from the API. The artist portal now keeps the error on its login page and opens the 2FA step there after a social sign-in, where it used to land on a missing `/login/2fa` page. The web-player landing no longer carries its own Google button and consent box in the hero; social sign-in lives on the sign-in and sign-up screens only.

### Patch Changes

- 3b5055b: Pinned the `effect` package that Prisma's config loader brings in to a release with the fix for GHSA-7589-6fvf-x4pw (a ReDoS in `Schema.TemplateLiteral`), because no Prisma release ships it yet.
- 6c00498: Clearing the listening history now also deleted the listener's playback events, and removing one track from the history deleted that track's events, as the Privacy Policy promises.
- Updated dependencies [0e9e756]
- Updated dependencies [365b735]
- Updated dependencies [67d6583]
- Updated dependencies [1e8e5f3]
- Updated dependencies [8ccab1b]
- Updated dependencies [9535870]
  - @bitrate/converter@3.1.0
  - @bitrate/support-core@0.2.0

## 3.2.0

### Minor Changes

- 27ebcf6: Added genres to release recordings: artists list the genre catalogue, tag each draft recording with one to three genres, and cannot submit while a recording has none. Publishing copies the genres to the catalogue track and gives the album the union of its tracks' genres. A migration seeds a starter catalogue of common streaming genres.

### Patch Changes

- c7c068f: An expired login lock now resets the failed-attempt counter. Before, the counter stayed at the threshold after the 15-minute lock ran out, so one more wrong password locked the account again and sign-in kept answering 429.

  The listener password-reset email now links to `/auth/reset-password`, the page the web player serves. It used to link to `/reset-password`, which redirected away and dropped the token. A password reset also lifts a login lockout now.

## 3.1.0

### Minor Changes

- 3225a00: Reworked the landing to lead visitors into the player: the header now has a GitHub link, a language switch and an always-visible "Start listening" / "Open player" button, and the brand idles in motion until hovered. The hero shows real captures of the player on a laptop and a phone in every theme, live platform totals from the new public `GET /api/v1/platform/stats` endpoint and a free · no install · open source line; the footer carries the Bitrate mark, a GitHub link and separate health for the API, the web player and the artist portal (via the new `/api/health` route). The team block became a jar of bubbles that can be opened, shaken or emptied into the footer, with up-to-date team and stack content, and the final scene's Newton's cradle can be pulled and released. Scrolling back no longer snaps the background shape. The auth screens are now fully translated (EN/UK/PL) with a guest language switch and default to the browser language; email/password sign-in now requires the legal acceptance box like sign-up, the auth panels fill the desktop height, and the mobile menu's log-out clears the player island. Artist and user pages are addressed by username, with old id links redirecting, and unknown usernames answer 404 in the API. The artist portal now sends the acceptances the artist actually ticked instead of always `true`.

### Patch Changes

- 3c272ec: Fixed listeners and staff being answered "Invalid email format" or "Invalid credentials" when the sign-in form sent their address with a capital letter or a stray space (autofill, mobile keyboards) — the artist-only fix now covers every audience. Listener sign-in, registration, password reset and verification resend, artist verification codes, staff sign-in and staff creation trim and lower-case the address; account lookups (including OAuth linking) ignore letter case, so accounts stored in mixed case are still found. A malformed address is now answered with the translated "Enter a valid email address".
- 893bb85: A playlist now holds each track once. Adding tracks skips the ones the playlist already has,
  and a request where every track is already there answers 409 "Track is already in this
  playlist" instead of appending a second copy. Duplicates added before this change stay until
  removed.

## 3.0.0

### Major Changes

- d18744d: Moved every artist-only endpoint under `/artists/` (ADR-0070). The artist workspace is now `/artists/me/...`: `/releases/**` → `/artists/me/releases/**`, `/release-tasks` → `/artists/me/tasks`, `/distribution` → `/artists/me/distribution`, and `/artist-{dashboard,analytics,music,notifications,profile,search,workspace}` → `/artists/me/{dashboard,analytics,music,notifications,profile,search,workspace}`. Account deletion is `DELETE /artists/me` instead of `DELETE /artists/:id`. The listener's followed artists moved from `GET /artists/me/following` to `GET /users/me/following/artists`. Removed the unused `POST /tracks`, `PUT /tracks/:id`, `POST /albums`, `PUT /albums/:id`, `DELETE /albums/:id` and `PUT /artists/:id`. web-artists and web-player call the new paths.

### Minor Changes

- 1b113a3: Move appearance and language controls into the responsive workspace sidebar. Restyle shared dialogs and add switching between accounts authenticated in the same browser, with server-side session links, token rotation, scoped removal and cross-tab account synchronization.
- 1b113a3: Create releases directly in their draft workspace, edit titles inline, and detect Single/EP/Album
  from active recording counts. Replace draft customization with a fixed editor layout and a danger
  zone. Owners can delete releases in every lifecycle state, including approved and published music;
  publication cannot restore a deleted release and shared recordings remain available elsewhere.
  Keep the recording list scrollable and reject exact audio-file duplicates within a release.
- 1b113a3: Build reviewed compilation releases from the artist's own published catalogue.
  Reuse canonical recordings, identifiers, likes and listening history without audio reupload
  or reconversion. Preserve shared recordings when a release is removed, and enforce original
  recording administrative takedowns across compilation appearances. Add a paginated, searchable
  recording picker and immutable linked recording metadata in the release workspace.

  Start compilation drafts from a dedicated card at the bottom of the artist profile;
  ordinary drafts keep their master upload flow.

- 1b113a3: Paginate artist analytics top tracks in groups of five, including tracks beyond the previous
  top-ten limit. Keep global ranking and the leader's bar scale across pages without reloading
  the rest of the analytics dashboard.
  Use a shared pagination component with clickable page numbers in analytics, Music and Distribution.
- 1b113a3: Allow Dashboard and Analytics tiles to use any width from one to twelve columns.
  Support fixed heights from one to twelve grid steps or automatic content height.
  Add edge/corner resize handles, precise size selectors and keyboard resizing, with
  smooth geometry transitions and matching card dimensions in preview and saved layouts.
  Persist dimensions while retaining compatibility with existing S/M/L layouts and stack
  cards at their natural height on mobile.

### Patch Changes

- 1b113a3: Block direct artist catalogue uploads and edits so recordings must pass through release review.
  New tracks stay private by default; approved release publishing and trusted imports explicitly
  grant visibility. Existing catalogue visibility is preserved.
- 01651ca: Switching tracks no longer floods the API with fragment requests. The API now exposes
  `Retry-After` to the browser; the player read the hidden header as `0` and retried a paced
  (429) fragment in a tight loop until the throttler blocked the listener. The player now waits
  a second when the header is missing and gives up after five 429s, handing the fragment to its
  regular backoff. nginx answers its own rate limit with 429 instead of 503 and gives CMAF
  fragment ranges their own budget, so a track switch no longer trips the generic API limit.
- 76b06e7: Fixed compilation previews and duplicate-audio checks matching the wrong original master after a
  recording was removed, signing out of saved accounts on logout, switching away from an account
  signed in past the saved-account limit, uploads into an emptied compilation, and uploads failing
  on a missing older master. A release whose recordings a compilation draft still uses can no longer
  be deleted. Top tracks reset to the first page when the period changes, read their page in one
  history scan, and sign-in pages no longer download workspace and landing styles.
- 11df63e: Tracks no longer stay in PROCESSING forever. Reprocessing a track or retrying a release now
  queued a new conversion even when an earlier failed one was still stored; a conversion that
  BullMQ failed for good outside the normal retries (a worker killed mid-job three times) marked
  the track FAILED; a sweep every 10 minutes failed tracks left processing with no live
  conversion, so their release stopped waiting; and storage calls on the worker got timeouts.
- 8c6109f: Split the API tracks module into `catalog/`, `ingest/`, `processing/`, `playback/` and `shared/`. `TrackUploadService` is replaced by `TrackIngestService`, `ReleaseTrackService` and `AudioConversionProducer`, and play sessions and CMAF delivery move to `TrackPlaybackController`. Routes, responses and queues are unchanged; in the contract only the two playback operation IDs are renamed (`TracksController_openPlaySession_v1` → `TrackPlaybackController_openPlaySession_v1`, `TracksController_streamRendition_v1` → `TrackPlaybackController_streamRendition_v1`).

## 2.0.0

### Major Changes

- fdfe873: Made CMAF the only stored audio format (ADR-0065). The worker now runs a single FFmpeg pass that
  produces the CMAF renditions; the progressive Opus files and the HLS ladder are no longer encoded
  or uploaded. Removed `GET /tracks/stream/:id`, `GET /tracks/stream/:id/hls/master.m3u8`,
  `GET /tracks/stream/:id/hls/:bitrate/:asset`, the Socket.io `AudioGateway` with its WebSocket
  guard and dependencies, and `playbackVersion` from tracks. A migration deletes non-CMAF track
  files and attempts on the removed processing steps, marks ready tracks left without CMAF
  renditions as failed, and makes the CMAF byte-index columns required.

  Admin processing diagnostics no longer list the removed `PROGRESSIVE_ENCODE`, `HLS_ENCODE` and
  `HLS_VALIDATE` steps; their DTO follows the regenerated contract.

- fe5b6ad: Review feedback is now one Markdown message: reviewers write it in a single editor with a formatting toolbar in the admin, and artists see it formatted. The API drops the separate required-change and recommendation lists (a migration folds existing ones into the message), so this is a breaking contract change. Artists split only the master now: publishing shares and the songwriter confirmation are no longer asked for or required, and new releases start with the artist as master owner. The artist workspace also gets a submit preview, a reworked draft step and stepper, a new analytics layout, a mini player with volume in Music, release artwork on track rows, page entrance animations and interface sounds that can be turned off in Settings.
- 0944701: The operator API moved into a process of its own (ADR-0068). `main.admin.ts` serves `/api/v1/admin/*` and the health and metrics endpoints on `ADMIN_API_PORT` (3007), and the public API process no longer registers any operator route. In production the operator API is reached only through the admin panel's own host; `api.<domain>` answers 404 for operator paths. Staff session cookies are now host-only on that host instead of spanning the parent cookie domain, and signing in, refreshing or signing out also clears the staff cookies an older session left on the parent domain, so staff sign in once more after the release. Each process publishes its own OpenAPI document: the public contract `v1.ts` no longer contains the operator paths, which moved to `admin-v1.ts`, imported as `@bitrate/contracts/admin`. Each document now declares one security scheme per session cookie, named after the cookie, instead of a single `cookie` scheme overwritten by the last one. The public API also stops allowing the admin panel's origin in CORS. The admin panel now calls the operator API on its own origin.
- 6ae3b35: Every play now opens a playback session (ADR-0067). `POST /tracks/:id/play-sessions` returns the manifest with a signed token and replaces `GET /tracks/:id/manifest`, which was removed. `GET /tracks/:id/cmaf/:bitrate` authorises by the `?t=` token instead of the access cookie; it serves a `Range` of at most one fragment (~10 s) exactly and answers any longer or missing range with one response released no faster than real time plus a 60-second allowance, so a track can no longer be downloaded at once. The budget is shared by all of a listener's sessions for a track, and a listener ahead of it gets `429` with `Retry-After`. Logout, password reset, sign-in revocation and staff session revocation or take-down revoke the user's playback sessions, and the token is redacted from API and nginx logs. The web player opens a session for each play, carries its token on every rendition request, reopens the session once on `403` and waits out a `429`.
- cde75d0: Removed the operator podcast endpoints (`/admin/podcasts`, episode take-down and restore) and the `podcasts:read|delete|restore` permissions because Bitrate became music-only (ADR-0066). A migration strips those permissions from stored roles and staff.
- 3bfb9fe: Removed the listener podcast and saved-episode endpoints, the `podcast` and `episode` moderation report subjects and the report subject's `parentId` because Bitrate became music-only (ADR-0066). A migration deletes podcast and episode reports and drops the `Podcast`, `Episode` and `UserSavedEpisode` tables.

### Minor Changes

- 4897948: Added `PUT /api/v1/artist-profile/locale`, which stores the artist's workspace language (`en`, `uk` or `pl`). It is a preference, so it needs no profile version and leaves the version unchanged; the artist profile response now includes `locale`. Transactional emails already follow this value where a template exists.

### Patch Changes

- 2af2804: Fixed artists being told "Invalid credentials" right after registering when the sign-in form sent their address with a capital letter or a stray space (autofill, mobile keyboards). Artist sign-in, registration and password reset now trim and lower-case the address, and account lookups ignore letter case, so older accounts stored in mixed case are found too.
- cfcd9c8: Fixed the transcode worker failing every conversion job in the production image with "Cannot find module '@bitrate/converter'". The image now ships the converter package that the API's pnpm link points to, and the image build fails if that import cannot be resolved.
- Updated dependencies [800f70a]
  - @bitrate/converter@3.0.0

## 1.5.0

### Minor Changes

- f2ff45b: Artists can now publish an approved release on Bitrate from the Launch stage, right away or as a premiere at the planned time, take it offline and publish it again. A release goes live all at once: its tracks stay hidden from listeners until every recording has been converted, then the album and tracks appear together and followers get one notification. The workspace links to the album in the player once the release is live. Admins can retry a failed publication and take a live release down; a release taken down by Bitrate cannot be republished by the artist. Artists can also delete a release draft. Track and album responses now include `publishedAt`.
- f2ff45b: The release workspace is split into four stages — Draft, Review, Deliver and Launch — each on its own screen, opening on the release's current stage. Actions that are not available yet stay visible but disabled, with the reason on hover and focus. The dashboard follows the artist design with the current release, attention items, recent releases, coming dates, activity and listening data. Release tasks are no longer part of the artist workspace: the Tasks page, the task panel and task results in search and notifications are gone. The delivery plan can now also be changed after Bitrate approves a release. Guests on public pages such as password recovery are no longer sent to the login page when the API reports them as signed out.
- f2ff45b: Accuracy is now confirmed once, by submitting the release for review, instead of in the rights form. A new release draft now credits its artist as performer, composer and lyricist with 100% of the master and publishing splits, so a solo release needs no credit or split work before review. A draft without credits, such as one created earlier, offers "I made it myself" to add the same credit in one step. Contributors can now be removed from a draft; their shares go with them. The release timing is now chosen in the draft — right away, or a premiere on a date and time in UTC — and can still be changed after Bitrate approves the release; Deliver is marked optional once approved. Select menus in the workspace keep readable options in every theme and their arrow clear of the edge.
- bd6d23a: Gave each account kind its own session cookies: `user_access_token`/`user_refresh_token` for
  the player, `artist_*` for the artists portal and `staff_*` for the admin panel. All of them
  live on the shared cookie domain, so the single `access_token`/`refresh_token` pair let a
  sign-in to one app overwrite the session of another — signing in to the admin logged the
  player out, and the other way round. The names are now fixed in code (`SESSION_COOKIE_NAMES`,
  mirrored in `@bitrate/contracts`) and `ACCESS_TOKEN_NAME`/`REFRESH_TOKEN_NAME` are gone.
  Existing sessions sign in once more; the old shared cookies are cleared on the next sign-in
  or sign-out.

### Patch Changes

- 9be2b87: Moved zod to 4.6.7, multer to 2.5.0, body-parser to 1.20.9 and 2.4.0, and undici 8 to
  8.12.2 to close the high-severity denial-of-service advisories in shipped code. nestjs-zod
  is patched so nullable fields stay nullable strings in the API contract under zod 4.6.
  ISO date-time strings validated by zod now need seconds, which `toISOString()` always has.
- Updated dependencies [9be2b87]
  - @bitrate/ncs-parser@1.0.1

## 1.4.0

### Minor Changes

- f9bff71: Podcast episodes became searchable on the server: `GET /v1/podcasts/{id}` accepted an optional
  `q` that narrowed the episode page and its total to a case-insensitive title or description
  match, and the podcast page searched and paged through every episode with it instead of
  filtering only the first 50 in the browser, while saving an episode updated the library
  optimistically and reported failures.

### Patch Changes

- e97e6c7: A code-health pass fixed bugs found in review and removed duplicated and wasteful work across
  the stack. The API created OAuth accounts atomically, deleted replaced avatars, closed storage
  streams on failure, kept muted notification categories from crowding out releases, reported
  playlist position races as conflicts and re-checked websocket sessions on a timer instead of on
  every message, with narrower reads and shared admin take-down, OAuth and ranking helpers. The
  landing page gave every scene its own particle layout again and stopped per-frame style reads;
  the player stopped rewriting the store on every progress tick and mutation errors were toasted
  once. The admin panel told load failures apart from missing records and kept the page when
  navigating search history; the artist dashboard themed its verify-email page and refreshed only
  the caches a release write changed. The carousel released its re-init listener and honoured
  consumer gaps, the player engine ignored superseded play requests, and the MP4 indexer and SVG
  colour detection did less work per file.
- Updated dependencies [e97e6c7]
  - @bitrate/converter@2.1.1

## 1.3.0

### Minor Changes

- 7eeb53a: Error responses gain an additive `code` field: the dictionary key the message was translated from (for example `errors.track.not_found`). A message that is still an untranslated English literal has no `code`. A validation failure answers `code: errors.validation.failed` plus an `errors` array of `{ path, code?, message }`, with each zod issue translated in the request locale (`validation.too_small.string`, `validation.invalid_format.email`, `validation.required`, …); a hand-written DTO message is kept as written and has no per-field `code`. The API now translates into en, uk, ru, pl and de (ru, pl and de are unreviewed machine-written text), falling back to en. Transactional emails keep en/uk: the mail locale comes from the account's stored locale, and any other value falls back to en. New `TranslatableException` base for keyed errors; a Jest scan (TypeScript AST) now fails when a file gains a literal exception message, `super()` message or DTO message beyond its count in the per-file baseline `apps/api/test/i18n-literal-baseline.json`, and also asks to lower the baseline when a file improves, so the baseline can only shrink.
- 97b1b5e: Add the artist Analytics page for Bitrate-owned listening signals. For the last 7, 28 or
  90 UTC days it shows plays and distinct listeners with the change against the previous
  period in words, plays per day as a single-series bar chart with hover values and a table
  view, and the top tracks. An artist without published tracks, or whose tracks nobody has
  played yet, sees a clear No data yet state instead of a chart of zeroes, and Spotify,
  Apple Music and YouTube Music read Not connected rather than zero. Analytics is now a real
  section in the workspace navigation and the dashboard links to it.
- 5da2f64: Add the protected artist dashboard with responsive navigation, verified server sessions,
  safe return-to-login redirects, two-factor sign-in and recoverable auth errors. Prepare the
  release workspace schema with contributors, recording/composition splits, UPC and territories;
  share pending two-factor cookies across the configured API/portal domain.

  Complete the artist email-verification flow: explain the verification requirement after
  registration and at login, handle confirmation links and allow resending expired links.
  Add six-digit artist verification codes with a ten-minute lifetime, atomic attempt limits
  and resend cooldowns. Match verification and two-factor forms to the existing auth style
  and report unavailable or local mail delivery without claiming an email was sent.

  Add artist-owned release draft creation and paginated workspace listing with validated
  inputs, session-derived ownership, soft-deletion filtering and private no-store responses.

  Connect Create release and Music to the release API: validate the title/type form, prevent
  duplicate submissions while saving, show confirmed drafts and paginated summaries, and
  handle loading, empty, malformed-response and retry states. Scope release query caches
  to the signed-in artist and keep one responsive layout across Light, Dark and Dim.

  Add the private database-backed Music catalogue: tracks/releases tabs, combined search
  and filters, stable sorting, pagination, read-only details and optional audio previews.
  Use the design's original cover/background assets and one layout across all three
  themes. Add owner-constrained preparation recordings and an opt-in idempotent demo
  seed without inserting public tracks or implementing publication and upload transitions.

  Add title/type editing for owned release drafts with a latest-summary read and an
  atomic owner/status/version-guarded PATCH. Keep entered values on failed or conflicting
  saves, validate responses before confirming success, refresh artist-scoped catalogue
  caches and reuse accessible responsive fields across create/edit dialogs.

  Add an addressable artist-owned release workspace with active private/existing
  recording metadata, optional scheduled date and credited participants. Bound relation
  previews with genuine totals, validate private API responses and refresh the workspace
  after a draft edit. Reuse the Pencil waveform and responsive desktop/mobile geometry
  across all three themes without fabricating review history or delivery results.

  Add planned UTC date/time editing and clearing for owned DRAFT workspaces through
  the existing version-guarded PATCH. Preserve omitted metadata and entered values
  on errors, and validate the saved instant before displaying success. Saving a plan
  does not submit review or start external delivery.

  Add credited participants to owned release drafts with validated names and unique
  roles. Persist each credit and the guarded release version in one transaction;
  refresh Music/workspace after confirmed writes and preserve form entries on errors.
  Use a shared responsive three-theme dialog with pending dismissal locks.

  Allow correcting an existing participant's name and roles with a current single-credit
  read and the same transactional draft/version guard. Preserve contributor identity,
  artist links and splits; repair legacy credits without roles and keep entries on
  conflicts or unconfirmed saves. Share the accessible form with contributor addition.

- 5258ea0: Add the artist notification center. The bell opens notifications split into Action
  required (overdue tasks, tasks due within two days, changes requested by the reviewer,
  failed store deliveries) and Updates (submitted, approved, released, live on a store), each
  linking to its release, with relative times and unread marking; a dot on the bell shows
  unread items and Mark all as read clears them. Notifications are derived from saved tasks,
  review and delivery states, so they never disagree with them; only the last-seen time is
  stored, in its own table.
- cc05365: Add the artist Profile and Settings pages. Profile edits the public handle, country, bio
  and links with a live preview, and uploads or removes the profile photo and header image
  through the object store with content checks, instead of client-supplied URLs. Writes carry
  the profile version, so two tabs never silently overwrite each other, and a taken handle
  reports a clear conflict. Settings shows the sign-in email and its verification, turns
  two-factor sign-in on with a QR code or manual key and off with a code, sends a password
  reset link, switches appearance, and deletes the account after the handle is typed.
  Profile and Settings are now real routes in the workspace navigation, in the designed
  order, and the Music upload shortcut explains that tracks are uploaded inside a release.
- abf65f1: Artists can now see the devices signed in to their account in Settings → Security. Each session
  records its browser and last activity at sign-in and on token refresh. An artist can sign out one
  other device or every device except the current one; the current session still ends through
  sign-out.
- 622b21c: Bitrate ships three languages: English, Ukrainian and Polish. Russian and German are removed from the web player's language picker and from the API's error and validation messages; a saved Russian or German preference, or a matching Accept-Language, falls back to English.
- 22e24a7: Notifications are now produced: following someone sends them a FOLLOW notification (once per unread follow), and a track's first publication sends a NEW_RELEASE notification to everyone following its artist. Both go through a BullMQ `notifications` queue, carry a structured `payload` for localized rendering, and never fail the follow or the conversion if the queue is down.
- 9024023: Add friends via requests: send, accept, decline and cancel friend requests, list friends with their presence (online, away, offline and what they are playing when they share it), remove friends, and notify on new and accepted requests.
- acf3455: Artists can switch notification categories (tasks and deadlines, Bitrate review, delivery and
  release) off for the in-app notification center from Settings → Notifications. Switched-off
  categories are no longer queried or shown there; the dashboard still lists anything that needs
  action. Email and push are shown as not sent yet instead of offering settings that do nothing.
- 7aa86ae: Privacy settings now take effect on the server: a private session records no listening, explicit content can be hidden from search and the feed, and three new settings (`showListeningActivity`, `followersVisible`, `publicPlaylistsOnProfile`) control friend activity, the new public follower lists (`GET /users/{id}/followers`, `GET /users/{id}/following`) and profile playlists. `GET /users/me/following/activity` shows what the people you follow last played. Recording a listen now answers `{ recorded, id, listenedAt }`.
- 816bb36: Rankings now come from real listening: a scheduled job recomputes track play counts, popularity and artist monthly listeners from listening history, and new endpoints serve an artist's top tracks (`GET /artists/{id}/top-tracks`), public playlists featuring an artist (`GET /artists/{id}/playlists`), an artists chart (`GET /charts/artists`) and genre-filtered track charts (`GET /charts/tracks?genre=`).
- 57ce6cb: Add the delivery plan and Distribution page, and the returning-artist dashboard. Artists
  plan which stores (Spotify, Apple Music, YouTube Music, Amazon Music, Deezer, TIDAL) and
  which territories a draft release goes to; saving a plan sends nothing. Each store reports
  an honest state: Not connected while no distribution partner is connected, and Pending,
  Live, Failed or Taken down only once a partner reports it. Behind this is one distribution
  adapter interface with a not-connected default and the documented delivery state machine,
  ready for a confirmed partner. The dashboard now shows, once a release exists, the current
  release with its remaining steps, items needing attention, next tasks, catalogue counts,
  upcoming planned dates and an analytics placeholder that never shows invented numbers.
- eb49605: Add artwork and master audio uploads to owned release drafts. Artists upload, replace and
  remove the cover (JPEG, PNG or WebP up to 20 MB, checked against its content) and add
  recordings from a WAV, FLAC, MP3 or OGG master up to 512 MB, which is stored privately in
  the object store and played back only by its owner. Recordings can be renamed, have their
  master replaced or be removed, which also deletes the stored file and frees the ISRC.
  Adding, replacing or removing audio clears the accuracy confirmation. Submission now also
  requires artwork and uploaded audio for every draft recording. Nothing is published or
  delivered by these uploads.
- ad7fb4c: Bitrate operators can now review artist release submissions. A new release review queue in the
  operator panel lists submissions oldest first. Each submission opens on its recordings with
  playable masters, its rights, credits and shares, its delivery plan and its earlier decisions.
  Operators holding `releases:review` approve a release or request changes, giving required changes
  and optional recommendations; a decision only applies to the version the operator read and is
  written to the audit log. Artists see the latest decision in their release workspace and can
  reopen a release sent back for changes, then submit it again.
- adef79e: Add rights confirmation, splits, identifiers and submission to owned release drafts.
  Artists record the master owner and confirm that every writer is credited and the
  information is accurate; changing credits clears both confirmations and changing splits
  clears accuracy. Recording and composition splits may stay partial in a draft but never
  exceed 100%. An optional UPC (with check digit) and per-recording ISRC are validated and
  kept unique. The workspace reports submission blockers and non-blocking notices, and a
  ready draft can be submitted for Bitrate review (re-checked in the same transaction) or
  withdrawn back to its draft. Submission never starts external delivery.

  The release workspace shows rights and identifiers, Master/Publishing splits with a live
  total, per-recording ISRC and a readiness checklist with blockers and notes. Artists edit
  rights, splits, UPC and ISRC in dialogs that keep entries on errors, confirm the review,
  submit for Bitrate review and withdraw the request.

- a172a4a: Add preparation tasks to releases. Artists add tasks with notes, a due date and an
  assignee chosen from the participants credited on the release, move them between To do,
  In progress and Done, edit and delete them. Tasks are planning notes: they stay editable
  after submission and never change the release version or its confirmations, and each task
  carries its own version so concurrent edits are rejected instead of overwritten. The
  release workspace has a Tasks panel, and the dashboard's Tasks page lists every task
  across the artist's releases with status filters, counts and overdue deadlines.
- 45b94a0: Recordings on a release now have a running order. Existing recordings keep their upload order,
  new uploads go last, and artists move recordings up or down in the release workspace. The new
  order must name every recording on the draft once, so a recording added or removed meanwhile
  fails the write instead of being placed silently. The operator review page lists recordings in
  the same order.
- 9b7c50f: Added `GET /albums/liked` and `GET /playlists/liked` for the signed-in user's saved albums and liked playlists, newest like first, and an optional `userId` filter on `GET /playlists` for one owner's public playlists.
- 0e9e5f8: Track lists show the album each track belongs to, linked to the album page, instead of "Unknown Album". The API gained `GET /albums/by-tracks?trackIds=…`, which answers the earliest live album of up to 100 tracks per call (null for singles). The player now uses the design system's type: Unbounded for headings and lyrics, Inter for text.
- b394751: Make the workspace search global. Besides the workspace sections, now including Profile
  and Settings, it finds the artist's releases, tracks and tasks by title as you type and
  opens the matching release workspace, or the Music tracks view for a track outside a
  release. The API answers at most five results per group and never returns deleted items.

### Patch Changes

- f38b32d: Conditional HTTP caching (ETag and a 30-second `Cache-Control`) is now opted into per route with `@HttpCacheable()` instead of a URL pattern. The same public catalogue reads stay cached — artists, albums and playlists lists and details, browse categories and track charts — while GET routes under `artists/auth/*`, which the pattern had matched by accident, no longer carry those headers. Swagger lists the deployed server once, from `API_BASE_URL` or `https://api.bitrate.me` when it is unset. `PrismaService` now extends `PrismaClient`, so a new model needs no hand-written delegate, and transaction results are typed precisely.
- e4472e6: Transitive dependencies with published advisories were moved to patched releases through workspace overrides: tinypool 2.2 under Docusaurus (two critical advisories), deepmerge-ts 8 under the Prisma CLI, serialize-javascript 7, uuid 11, postcss-selector-parser 7 and katex 0.18. node-forge and braces, used only by Expo's build tooling, have no patched release yet and are listed in the audit's ignore list with that reason.
- b6f11ac: Release master uploads are now read, probed and removed only through a path inside the private upload directory, the same guard track uploads already use.

## 1.2.0

### Minor Changes

- 7ea6a2c: Whole releases can now be taken down from the operator panel instead of track by track. The API gains `GET /admin/albums` (search by title, `status=active|deactivated|all` defaulting to active, `artistId`, and a `createdAt`/`title`/`releaseDate` sort allowlist), `GET /admin/albums/:id` with the album's tracks in disc and track order and each track's processing status, `DELETE /admin/albums/:id` (soft delete) and `POST /admin/albums/:id/restore`, behind the new `albums:read`, `albums:delete` and `albums:restore` permissions. Taking an album down only stamps the album: its tracks are not touched and stay independently manageable. The panel adds `/albums` and `/albums/:id` with a confirm dialog and optional reason for take-down and restore, and an Albums entry in the sidebar. Only `albums:read` joins the built-in MODERATOR template, and that template only seeds the role on first boot: existing moderators gain nothing until an administrator edits them on `staff/:id`; `albums:delete` and `albums:restore` stay administrator-only.
- 221fd45: Operators can now act on many rows at once. The API gains four batch routes, each taking `{ ids }` (1 to 100 distinct uuids, otherwise 400) and answering 200 with a per-id result and counts even when some ids fail: `POST /admin/moderation/reports/batch/resolve` and `.../batch/dismiss` under `reports:advance`, `POST /admin/tracks/batch/take-down` under `tracks:delete`, and `POST /admin/users/batch/deactivate` under `users:delete`. Every id goes through the same service method as its single-entity route, so 404/409 rules and side effects such as ending a deactivated listener's sessions are unchanged. Each affected entity gets its own audit row; failed ids get none, and the request itself no longer adds an aggregate row (routes can opt out of the request-level audit row with `@SkipAudit()`). The panel adds a checkbox column and select-all-on-page to the moderation queue, catalog and listeners lists, a batch action bar shown only to operators holding the matching permission, one confirm dialog listing every affected row, and a per-row result summary before the list reloads. The selection clears when the page or a filter changes. No new permissions and no migrations.
- 8c9d697: Operators can now export the listener, artist, catalog and moderation lists as CSV. The API gains `GET /admin/users/export.csv`, `GET /admin/artists/export.csv`, `GET /admin/tracks/export.csv` and `GET /admin/moderation/reports/export.csv`, behind the new `users:export`, `artists:export`, `tracks:export` and `reports:export` permissions. None of them joins the built-in MODERATOR template: the files carry email addresses and other personal data, so they are administrator-only until an administrator grants them on `staff/:id` (the template only seeds the role on first boot, and existing moderators gain nothing). Each route takes the same filters and sort as its list, minus pagination, and reuses that list's `where` and ordering with the `id` tie-break, so the file holds exactly the rows the list shows across every page; the catalog without `sort` follows the list's problem-first order. Rows are read in batches of 1000 and streamed, never loaded whole, and the file is capped at 50 000 rows. `X-Export-Truncated: true|false` is sent on every export (true when the cap cut the file short) and the panel tells the operator so; CORS exposes it and `Content-Disposition`. The response is `text/csv; charset=utf-8`, `attachment; filename="<resource>-<UTC timestamp>.csv"`, UTF-8 with a byte order mark so Excel opens it correctly, CRLF line endings and RFC 4180 quoting (cells with a comma, quote, CR or LF are quoted and inner quotes doubled). Dates are ISO 8601 UTC, booleans `true`/`false`, null is an empty cell, and a text cell starting with `=`, `+`, `-`, `@`, tab or CR is prefixed with `'` against spreadsheet formula injection. Every export writes one audit row (`admin-users.export`, `admin-artists.export`, `admin-tracks.export`, `admin-moderation.export`) holding the filter summary, the row count and whether it was truncated; exports are GETs, which the request interceptor does not audit.

  Column sets, in order. users: `id, username, email, emailVerifiedAt, twoFactorEnabled, lockedUntil, deletedAt, createdAt`. artists: `id, username, email, verified, monthlyListeners, country, emailVerifiedAt, twoFactorEnabled, deletedAt, createdAt`. tracks: `id, title, artistId, artistUsername, processingStatus, processingError, processingAttempts, processingFinishedAt, deletedAt, createdAt`. reports: `id, status, entityType, entityId, reason, details, reporterId, resolvedAt, createdAt`. Media, free-form profile text, security counters and `updatedAt` are deliberately left out.

  The panel adds an Export CSV button to the listeners, artists, catalog and moderation lists, shown only to operators holding the matching export permission. It downloads the server's CSV for the filters and sort in the current URL over the existing cookie-authenticated HTTP layer (a blob download, no token in JavaScript), with an inline error when it fails. No migrations.

- 0cc0f34: Genres can now be managed from the operator panel. The API gains `GET/POST /admin/genres`, `GET/PATCH/DELETE /admin/genres/:id` behind the new `genres:read`, `genres:write` and `genres:delete` permissions: the slug is derived from the name when absent, the colour must be a `#rrggbb` hex string, a taken slug answers 409, and deleting a genre that tracks, albums or artists still reference answers 409 with the reference counts (the delete is physical, no migration). The panel adds `/genres`, `/genres/new` and `/genres/:id` with a confirm dialog for the delete. Only `genres:read` joins the built-in MODERATOR template, and that template only seeds the role on first boot: existing moderators gain nothing until an administrator edits them on `staff/:id`; `genres:write` and `genres:delete` stay administrator-only.
- 1f4e46d: Abusive or misleading public playlists can now be moderated from the operator panel in two tiers. The API gains `GET /admin/playlists` (public playlists only, search by title, `status=active|deactivated|all` defaulting to active, `ownerId`, and a `createdAt`/`title` sort allowlist), `GET /admin/playlists/:id` with the owner and the first 50 tracks in playlist order, `PATCH /admin/playlists/:id/visibility` with `{ isPublic, reason? }`, `DELETE /admin/playlists/:id` (soft delete) and `POST /admin/playlists/:id/restore`, behind the new `playlists:read`, `playlists:hide`, `playlists:delete` and `playlists:restore` permissions. Hiding is the gentler tier: it forces the playlist private without deleting it. Taking it down is the harder tier: it soft-deletes it. The two are independent, so restore never re-publishes a hidden playlist and un-hiding never restores a taken-down one. An un-hide is only accepted when the latest operator visibility action on the playlist was a hide, so an operator can never publish a playlist its owner made private. The panel adds `/playlists` and `/playlists/:id` with confirm dialogs and an optional reason, a Playlists entry in the sidebar, and a link from a moderation report's playlist subject to its detail page. Only `playlists:read` and `playlists:hide` join the built-in MODERATOR template, and that template only seeds the role on first boot: existing moderators gain nothing until an administrator edits them on `staff/:id`; `playlists:delete` and `playlists:restore` stay administrator-only. Because no column records who hid a playlist, a hidden playlist leaves the list (which shows public playlists only) and is reached through a report, the audit log or its URL rather than the list.
- b36f1d4: Podcasts and their episodes can now be taken down from the operator panel, each independently of the other. The API gains `GET /admin/podcasts` (search by title, `status=active|deactivated|all` defaulting to active, and a `createdAt`/`title` sort allowlist), `GET /admin/podcasts/:id` with every episode and its own take-down state, `DELETE /admin/podcasts/:id` and `POST /admin/podcasts/:id/restore` for the podcast, and `DELETE /admin/podcasts/:id/episodes/:episodeId` and `POST /admin/podcasts/:id/episodes/:episodeId/restore` for a single episode, which answers 404 for an episode that belongs to another podcast. Taking a podcast down never changes its episodes and taking an episode down never changes its podcast. The permission catalogue gains `podcasts:read`, `podcasts:delete` and `podcasts:restore`; episodes reuse the delete and restore grants. The built-in moderator template gains only `podcasts:read`, and existing moderators gain nothing until an administrator edits them on staff/:id, so delete and restore stay with administrators. The admin panel gains Podcasts and Podcast detail pages with an Episodes tab and a Metadata tab, confirmation dialogs with an optional reason, a sidebar entry under Operations, and podcast and episode subject links on the report detail page.
- ddf0c9f: The Overview dashboard gains a drill-down on its reports card. The API adds `GET /admin/overview/reports-by-type` under `overview:read`, returning moderation reports filed per UTC day over the same `days` window as the overview series (1 to 365, default 30), with one zero-filled series per entity type plus totals. The panel adds `/overview/reports`, a stacked bar chart of those series built from the existing chart components, a 7/30/90-day range kept in the URL, and a link per entity type to the moderation queue filtered by that type across every status. The reports card on the Overview links to it.
- 6b10244: Store and serve images and seeds through `STORAGE_SERVICE`; the local storage directory is gone (breaking for deployments: the `api_storage` volume is removed from the production compose file, so copy any existing objects into the bucket before deploying, see the deployment runbook). Track covers and user avatars are validated in memory and uploaded to SeaweedFS under `tracks/covers/<uuid>.<ext>` and `users/avatars/<uuid>.<ext>`, with no image ever written to local disk. `ServeStaticModule` is replaced by a route at the same `/static/<folder>/<file>` URL that streams only public image keys from the object store with `Cache-Control: public, max-age=31536000, immutable` and Range support; stored values and client URLs do not change. The seeds download covers into memory and audio into the private upload directory, then upload through `TrackUploadService`. `apps/api/storage`, `storage.config.ts`, the `/app/storage` image directory, the `prod:storage:*` tasks and the `backup.sh` storage archive are removed (`--no-storage` is still accepted and ignored). `@bitrate/contracts` only reflects a corrected description of where track covers live.
- 5b1870d: **Breaking (released as minor while the product is on 0.x):** clients that register users or artists, or upload tracks and albums, must now send the acceptance fields and `rightsConfirmed: true`.

  Registration now requires accepting the legal documents. The API rejects user and artist registration (and the creation of new accounts through Google or Facebook sign-in) unless the Terms of Use, Community Guidelines and Privacy Policy, and for artists the Artist Agreement, are accepted, and it stores the accepted revision and time on the account. The web player and artist apps show the matching required checkboxes and a notice next to the social sign-in buttons, and publish the draft legal documents under /legal/<document>; ui-react gains a Checkbox component.

  Uploading a track or creating an album now requires `rightsConfirmed: true` and stores the Artist Agreement revision and time on the track or album; replacing a track's audio requires it too. `GET /auth/me` reports `legalAcceptanceRequired`, and `POST /auth/legal/accept` records the current revision, which the web player's blocking dialog uses for accounts that never accepted or accepted an older revision. The legal pages now include a Complaints and reports page, and the registration checkboxes link the Terms of Use, Community Guidelines and Privacy Policy in a new tab.

- 6d7a84a: Remove the local storage driver: `STORAGE_DRIVER` and `LocalStorageService` are gone and `STORAGE_SERVICE` is always the S3-compatible object store (breaking: `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY` and `S3_SECRET_KEY` are now required to boot, and the transcode worker no longer has a production guard against the local driver). `task infra:up` now starts SeaweedFS with its bucket, `task dev:up` starts the standalone worker with the rest of the stack (the `worker` compose profile and `worker:up`/`worker:down` are removed), and integration and e2e specs run against SeaweedFS.
- b91be3f: Add a standalone transcode worker entrypoint (`dist/src/main.worker.js`, `pnpm --filter @bitrate/api start:worker`). It runs only the audio-conversion consumer in a Nest application context with no HTTP listener, forces `AUDIO_PROCESSING_WORKER_ENABLED=true`, drains active jobs on SIGTERM, and refuses to start with `NODE_ENV=production` and `STORAGE_DRIVER=local`. The consumer, attempt recorder and both queue registrations move into a shared `TranscodeModule`. The API process is unchanged until `AUDIO_PROCESSING_WORKER_ENABLED=false` is set on it.
- d53dee9: Route the audio pipeline through `STORAGE_SERVICE`: uploads land in a temporary directory and are moved to storage as masters, `ConvertAudioJob` names the master by key (breaking: `inputPath` and `outputDir` are gone, and an unrecognised payload goes to the dead-letter queue), the consumer transcodes in a per-job scratch directory (`AUDIO_SCRATCH_ROOT`), and the S3 driver now returns signed API URLs instead of presigned object-store URLs.
- c27668d: The transcode worker now answers on an internal-only port (`WORKER_HTTP_PORT`, default 9101, never published): `/health/live`, `/health/ready` (PostgreSQL, the BullMQ Redis connection and the object store) and a `METRICS_TOKEN`-protected `/metrics` with `bitrate_worker_` queue gauges and job counters and durations. The prod and preprod `worker` services get a real Docker healthcheck on `/health/live`, Prometheus scrapes a separate `bitrate-worker` job, and Grafana provisions a "Transcode pipeline" dashboard.

### Patch Changes

- e94507c: Replace the deprecated `prom-client` with its successor `@prometheus-io/client`. Metric names, labels and buckets are unchanged.
- 1ae22a6: The built-in MODERATOR role's seeded description now lists the read access to genres, albums, playlists and podcasts and the playlist hiding it gained, and the exports, restores, session revocation and take-downs it does not hold. Only a newly seeded role gets the new text; an existing role keeps its stored description, which administrators edit on the roles screen.

## 1.1.3

### Patch Changes

- 0665062: `docker-compose.prod.yaml`'s `api` service `environment:` list is an explicit allowlist —
  `USER_WEB_HOST`/`ARTIST_WEB_HOST` were on it, `ADMIN_WEB_HOST` was not. Even with the variable
  set on the `production` environment and rendered into `.env` by `deploy_reusable.yml`, the `api`
  container never saw it: compose only passes through names this list names. Added
  `ADMIN_WEB_HOST` to close the last gap in the admin-panel CORS fix.

## 1.1.2

### Patch Changes

- eb48b85: Fixed the admin panel's login failing in production with a CORS preflight rejection
  (`No 'Access-Control-Allow-Origin' header is present`). `getAllowedOrigins()` only ever knew
  about `USER_WEB_HOST`/`ARTIST_WEB_HOST` — the admin frontend's own origin was never added when
  the operator panel shipped. Added `ADMIN_WEB_HOST` alongside them, resolved with no fallback to
  the legacy `WEB_HOST` (admin is a distinct, newer audience, so silently accepting the web
  player's origin as an admin origin would be worse than failing loudly on a missing variable).
  Also wired `ADMIN_WEB_HOST` through `deploy_reusable.yml`'s preflight and `.env`-render steps,
  the same gap `CLOUDFLARE_TUNNEL_TOKEN` had.

## 1.1.1

### Patch Changes

- 8da2953: Fixed production deploys failing at `task prod:deploy` with `CLOUDFLARE_TUNNEL_TOKEN is missing
a value`. The `cloudflared` service in `infra/docker-compose.prod.yaml` has no profile gate, so
  it is always part of the stack, but `deploy_reusable.yml`'s preflight and `.env`-rendering steps
  never knew the name — even with the secret already set on the `production` environment, it was
  never read or written into the rendered `.env`. Added `CLOUDFLARE_TUNNEL_TOKEN` to the required
  variable list, both steps' `env:` mappings, and the render body.

## 1.1.0

### Minor Changes

- 0ab550c: Added three operator-panel API surfaces: a zero-filled daily time-series endpoint
  (`GET /admin/overview/series`) covering uploads/processing outcome, signups, listens, and
  moderation reports over a configurable trailing window; a paginated listening-history
  endpoint for a user (`GET /admin/users/:id/listening-history`); and paginated tracks/albums
  endpoints for an artist's publications (`GET /admin/artists/:id/tracks`,
  `GET /admin/artists/:id/albums`). Playlists are user-owned in this schema, not artist-owned,
  so no artist-scoped playlist endpoint was added. Also adds a `ListeningHistory.listenedAt`
  index backing the new daily listens aggregation.
- 43c90ca: Added `GET /admin/overview`, an aggregate operator landing summary behind a new `overview:read` permission: open/reviewing report counts, track pipeline counts by processing status with a stuck-upload count and its threshold, deactivated user/artist counts, signups and uploads in the trailing 7 days, and the 10 most recent audit log rows with the actor resolved. Signups and uploads are historical activity counts — a row counts if it was created inside the window, whether or not it was soft-deleted afterward — same rule for users, artists, and tracks. `overview:read` is add-only in the permission catalogue and not part of the built-in MODERATOR template — administrators reach it by identity, everyone else only once granted. The regenerated contract carries the new `AdminOverviewEntity` response shape and the `overview:read` permission literal.

  The operator panel's root route (`/`) is now this dashboard itself, gated by `overview:read`, replacing the old unconditional redirect to `/moderation` — sign-in now lands on `/` too, not a fixed screen. Every tile links to the matching filtered list where one already exists and the signed-in operator holds that list's own read permission (`/moderation`, `/catalog?status=FAILED`, and so on — the open-reports link omits `status=OPEN` since that is the moderation queue's own default); a tile whose target the operator can't reach renders as a plain count instead. Stuck tracks and deactivated accounts also render as plain counts for now, since the catalog has no "stuck" status filter and the users/artists lists have no deactivated filter yet. A new "Overview" link sits at the top of the sidebar with no section caption of its own, and an operator without `overview:read` who lands on `/` is sent to the first screen their permissions actually reach, same as any other denied route.

- 43c90ca: Extended the operator surface's tracks, users, artists, moderation, and audit endpoints with the
  detail views and take-down workflow the admin panel needs:

  - Tracks, users, and artists each gain a `status=active|deactivated|all` list filter, a
    `DELETE`/`restore` pair (`tracks:delete`/`tracks:restore`, `users:restore`,
    `artists:restore`), and — for users and artists — `POST /:id/sessions/revoke`
    (`users:revoke-sessions`, `artists:revoke-sessions`) that deletes every active session for the
    account. **Access ends on the account's next request, not on token refresh** — every guarded
    route looks the session up by its hashed token on every request, so a revoked or taken-down
    session is rejected the moment it is next presented. An **already-open WebSocket connection is
    unaffected until it disconnects on its own** — the socket guard rejects a deleted account only
    at connect time; evicting a live connection on take-down is a known limitation, not covered by
    this change. Taking a track/user/artist down also revokes its account's sessions in the same
    transaction, and a repeated `DELETE`/`restore` (or `POST /reprocess` on a taken-down track,
    or `PATCH` verification on a taken-down artist) now answers **409 Conflict**, not 404 — a
    concurrent second request loses the same race. Every destructive/restorative write accepts an
    optional `{ reason?: string }` body (trimmed, 1–500 chars), recorded in an audit row alongside
    the affected id's before/after state — in the same transaction as the mutation. The existing
    `DELETE /admin/users/:id` and `/admin/artists/:id` routes stay backward compatible: the body is
    optional.
  - Fixed a security gap in the listener account surface: a soft-deleted user's cookies kept
    working. `UserAuthGuard`/`OptionalUserAuthGuard` now scope every session lookup to
    `deletedAt: null`, `UsersService`/`UsersPrivateService` do the same for every by-id/email/
    username lookup, and every entry point that can mint a session for a listener — password
    login, 2FA completion, refresh, and Google/Facebook OAuth — now refuses a soft-deleted account
    with the same generic "Invalid credentials" error a nonexistent account gets, never revealing
    the account's take-down state. `WsUserAuthGuard` rejects a soft-deleted user at connect for the
    same reason (see the live-socket limitation above). Artists already had this coverage through
    `ArtistsPrivateService`/`ArtistsService`, which this change did not need to touch.
  - Every admin list route's `ApiQuery` declarations now match its zod query schema exactly — the
    `status` filter had never been documented on tracks/users/artists, nor `entityType` on
    moderation reports, nor `entityId` on audit logs, despite each already being accepted and
    validated. A new coverage spec (`admin-list-query-coverage.unit-spec.ts`) fails the build if a
    future list route's documented params and validated params ever diverge again.
  - `GET /admin/tracks/:id`, `/admin/users/:id`, and `/admin/artists/:id` no longer exclude
    soft-deleted rows — an operator can now review a deactivated account or taken-down track before
    deciding whether to restore it. Track detail adds its audio renditions, artist credits, genres,
    albums, and open report count; user detail adds playlist/liked-track/listening-history/reports-
    filed/active-session counts (playlist counts now exclude soft-deleted playlists); artist detail
    adds track/album/active-session/open-report counts.
  - `GET /admin/moderation/reports/:id` now resolves the reported entity (track, album, playlist,
    artist, podcast, episode, or user) to a linkable subject with its title, deletion state, and —
    for an episode — its parent podcast id. `subject` is always present in the response and
    `nullable` rather than optional. The list endpoint gains an `entityType` filter. `GET
/admin/audit` gains an `entityId` filter.
  - Fixed a blind spot in the operator dashboard's stuck-track count: a track a worker never
    dequeued has `processingStartedAt: null` forever, so it never crossed the stuck threshold. The
    count now falls back to `updatedAt` when `processingStartedAt` is null.
  - Track delete/restore now return the same operator row shape (`AdminTrackEntity`, with the
    artist's username resolved) their Swagger contract promises, instead of the raw Prisma row —
    which leaked internal columns such as `audioUrl`, `lyrics`, and `isrc`.
  - The operator panel adds listener detail (`/users/:id`) and artist detail (`/artists/:id`)
    pages: activity counts, a link to the account's filtered audit history, and — gated by the
    matching permission and hidden when not applicable — deactivate, restore, and revoke-sessions
    actions, each behind an inline confirm step with an optional reason (trimmed, up to 500
    characters; an empty reason is never sent). Artist detail also hides/disables verification
    once the account is deactivated, since the API now refuses that write with a 409. Both list
    screens gain an Active/Deactivated/All status filter (defaulting to Active and omitted from a
    clean URL) and now link each row's name to its detail page; the dashboard's "Deactivated
    listeners"/"Deactivated artists" tiles link to the matching filtered list.
  - The operator panel adds track detail (`/catalog/:id`) and moderation report detail
    (`/moderation/:id`) pages, following the same pattern. Track detail shows processing state
    (with the stuck badge), attempts/started/finished, the last recorded error, stored renditions
    (format/bitrate/codec/size), artist credits, genres, albums, and open report count, plus
    gated Reprocess / Take down / Restore actions (reprocess is hidden once a track is taken
    down) and a "Processing history" placeholder section a follow-up change fills in. Report
    detail shows the reporter, details, and status, with the resolved subject linked to its own
    panel page when one exists (track, artist, user) or rendered as plain text otherwise (album,
    playlist, podcast, episode — an episode also shows its parent podcast id), a "Subject no
    longer exists" message for a null subject, and other reports on the same subject, each
    linking to its own detail page. The catalog list gains an Active/Taken down/All filter
    (separate from the existing processing-status filter) and now links each row's title to its
    detail page and shows a "taken down" badge; the moderation queue gains an entity-type filter
    and now links each row to its detail page. The dashboard's "Stuck tracks" tile stays
    unlinked — the catalog has no filter for it yet. `isTrackStuck` now matches the API's own
    rule exactly: it falls back to `updatedAt` when a track never recorded a `processingStartedAt`,
    instead of reading such a track as fresh forever.
  - The service-level audit row a take-down/restore/revoke-sessions mutation writes now carries the
    same `requestId` (in `metadata.requestId`) and `ipAddress` as the generic row `AuditInterceptor`
    writes for the same request, so the two can be joined. A new `@AuditContext()` param decorator
    reads both off the request the same way the interceptor does. `before`/`after` snapshots now
    serialise `Date` fields with `.toISOString()` instead of relying on Prisma's `JSON.stringify` at
    write time, and `writeTakeDownAudit`'s `metadata` is built as a properly typed
    `Prisma.InputJsonObject` with no `as` cast.

- 0ab550c: The admin track list and detail responses now expose `cover`, the track's stored cover image filename, so the operator panel can render the track's actual artwork instead of a placeholder. `<bitrate-player>` in the track detail page now shows the track's real cover art, joined from the stored filename to the API's static URL, instead of its built-in placeholder.
- 43c90ca: Added `GET /admin/tracks/:id/audio` and `HEAD /admin/tracks/:id/audio`, staff-only endpoints (`tracks:read`) that stream a READY track's highest-bitrate CMAF rendition — or the one named by `?bitrate=` — for operator playback, honoring an inclusive `bytes=` Range with 200/206/416 responses. A taken-down (soft-deleted) READY track stays playable so an operator can review it before deciding whether to restore it; a track that is missing, not READY, or has no CMAF rendition at the requested bitrate returns 404. The `HEAD` route returns the same headers with no body and no storage round-trip, so a client can probe session/rendition availability before assigning `src`. The regenerated contract carries the new `/api/v1/admin/tracks/{id}/audio` path.

  The operator panel's track detail page now plays a READY track, taken-down ones included, with a quality selector when several CMAF renditions exist. Playback never starts on its own, probes the session before assigning a source so an expired access token is refreshed first, and stops when the operator leaves the page.

- 011e415: Added English/Ukrainian internationalisation to the API: error and validation responses are
  now translated by the global exception filter based on `Accept-Language` (falling back to
  English for an unsupported language), and transactional password-reset/email-verification
  mail renders in the recipient's own stored `locale` rather than the request that triggered
  it. `User` and `Artist` gained a `locale` column (default `en`), set at registration from
  `Accept-Language`. A CI check now fails the build on any drift between the `en`/`uk`
  dictionaries, or a translation key referenced in source but defined in neither.
- 0ab550c: Every API response that returns a body now declares a real, type-checked schema instead of a hand-written `$ref` string or no schema at all, so the generated OpenAPI contract no longer carries dangling references or untyped response bodies — new entities were added for the playlist detail, search, history, follow/unfollow, and 2FA-required-at-login shapes, and the artist "get current authenticated artist" endpoint was corrected to type its response as the artist entity it actually returns instead of the wrong user entity. The three modules that each declared their own `LoginDto` — admin, artist, and user auth — were renamed to `AdminLoginDto`, `ArtistLoginDto`, and `UserLoginDto`, clearing the "Duplicate DTO detected" warning Nest logged at startup and fixing two of the three login endpoints, which had been documented in the generated contract with the wrong request body shape. The admin panel's staff sign-in request DTO now binds to the renamed `AdminLoginDto` contract key. The 2FA-enrollment response (QR code and manual secret) is now a named `UserTwoFactorSetupEntity`/`ArtistTwoFactorSetupEntity` instead of an inline anonymous schema, and the admin audio stream/probe endpoints now declare their binary `audio/mp4` body and `Accept-Ranges`/`Content-Range` headers explicitly instead of relying on a bare `ApiProduces` with no schema.
- d2bfd92: Added `sort`/`order` query parameters to the six paginated operator-facing list endpoints
  (`/admin/artists`, `/admin/audit`, `/admin/moderation/reports`, `/admin/tracks`,
  `/admin/users`, `/admin/staff`), each backed by an explicit per-resource field allowlist
  that rejects any other value with a 400. Omitting `sort` keeps each endpoint's existing
  ordering unchanged, including the track pipeline's attention-first (failed/stuck-first)
  default — choosing a `sort` on that endpoint replaces it with a plain ordering instead.
- 6a48275: Gave operators an interface again, for the first time since the Kottster panel was deleted. The API grew a `Staff` identity kept deliberately separate from `User` — `ADMIN`/`MODERATOR` roles, its own session model, no self-registration and no OAuth — behind `POST /api/v1/admin/auth/login`, `/refresh`, `/logout` and `GET /me`, guarded by a new `@AdminAuth(...roles)` decorator. `AuditLog` finally has a writer: the existing global audit interceptor now recognises a staff actor, so every operator mutation records who did what and from where instead of filing it as anonymous.

  Four operator surfaces sit behind that: the moderation queue, which finally reads the `ModerationReport` rows the API had been collecting with nothing to read them; artist management with verification and soft delete; listener management; the catalog pipeline, listing tracks by processing state with failures and longest-stuck uploads first, and a reprocess action that reuses the existing audio-processing queue rather than adding a second one; and a read-only audit log with each row's actor resolved to a username server-side. Every mutation requires `ADMIN`; reads are open to `MODERATOR` as well. No response includes a password or two-factor secret, and lists exclude soft-deleted rows by default.

  The panel itself is `apps/admin`, an Angular 22 zoneless SPA on spartan-ng, served at `admin.<domain>` behind `X-Frame-Options: DENY`. It goes through the API rather than around it, which was the condition ADR-0025 set for any replacement. Its data layer diverges from the other frontends on purpose and at some cost — `HttpClient` instead of `openapi-fetch`, no query cache at all, and request and response shapes written by hand as zod schemas because the generated contract could not describe endpoints that did not exist when the app was started.

  One thing worth knowing before the next migration: `prisma migrate dev` wanted to drop the four GIN trigram indexes that back search, because `schema.prisma` has no syntax for them and Prisma therefore reads them as drift. They were removed from the generated SQL by hand and the whole chain was replayed against an empty database to prove the indexes survive. Every future generated migration will want to drop them again — see `.claude/rules/api-rules.md`.

- efcc52c: Laid the foundation for per-operator permissions, replacing the fixed `StaffRole` enum. Authorisation now lives on `Staff.permissions`, a string array checked against a code-owned catalogue (`reports:*`, `artists:*`, `tracks:*`, `users:*`, `audit:read`, plus the protected `staff:*`/`roles:*` reserved for the built-in ADMIN role); a `Role` row is a template copied onto an operator at assignment time and kept afterwards only as provenance/display via `Staff.roleId`. The built-in ADMIN role still passes every permission check by identity, and MODERATOR keeps its existing access through a template equal to every grantable permission. Every operator route now declares `@RequirePermission(...)` in place of the old `@StaffRoles(...)`/role-array form on `@AdminAuth()`, with the guard, coverage spec, and both seed scripts updated to match. The migration backfills every existing operator's `permissions` from their prior role so no account silently loses access on deploy. Staff/role management endpoints and the admin panel UI for any of this are not part of this change.
- 4bc7da4: Added the operator-facing role-template and staff-management API: `/admin/roles` (list/get with
  per-role active-operator `holders` and `divergentHolders` counts, `/admin/roles/permissions` for
  the full permission catalogue with a `heldBy` count per permission, create/edit/delete of
  non-`ADMIN` role templates) and `/admin/staff` (list/get, create an operator, reassign its role,
  replace its own permission set, and deactivate it — deactivation also revokes every session for
  that operator in the same transaction). Assigning a role copies its current template onto the
  operator; editing a template afterwards does not reach operators already assigned it. The
  built-in `ADMIN` role can never be edited or deleted and its own `permissions` are always `[]`;
  the built-in `MODERATOR` template may be edited but not renamed. An operation that would leave
  zero active operators holding the built-in `ADMIN` role is rejected. Every permission change
  (creation, role reassignment, or a direct permission edit) writes its own detailed audit row —
  before/after/added/removed — inside the same transaction as the write, alongside the generic row
  the global audit interceptor already records for every mutating request.
- 43c90ca: Added a durable per-attempt processing log for the audio pipeline
  (`TrackProcessingAttempt`, one row per BullMQ attempt — successes compact, failures carrying
  the redacted step/error detail) and the operator endpoint that reads it:
  `GET /admin/tracks/:id/processing-attempts` (`tracks:read`, newest first, paginated,
  404 for an unknown id, reachable for a soft-deleted track). `@bitrate/converter`'s FFmpeg
  calls now run through a bounded stderr ring buffer and throw a typed `FfmpegError` carrying
  `exitCode`/`signal`/`timedOut`/`stderrTail`, which the API classifies and redacts before
  persisting. The operator panel's track detail page (`/catalog/:id`) now has a "Processing
  history" section reading that endpoint — a table of attempts with their trigger, outcome
  badge, failed step, duration, error code/message, `willRetry`/`retryable` wording, and worker
  host, with a keyboard-operable diagnostics disclosure (command line, stderr tail, stack, and
  a clipboard "Copy diagnostics" action) on any attempt that has detail to show. A track stuck
  processing or with a failed row on the catalog list, and its own detail page, now link to
  this section directly. The failed/stuck take-down and restore conflict messages on the track
  detail page now say "taken down" instead of the account-oriented "deactivated" wording they
  borrowed from the users/artists screens.

### Patch Changes

- 43c90ca: Added `pnpm --filter @bitrate/api db:seed:admin`, an additive and idempotent fixture script that
  creates the stuck/failed tracks, moderation reports across every status and entity type,
  deactivated users/artists, an unreferenced genre, extra staff and roles, and audit history the
  admin panel's coverage work is verified against. Never clears existing data and unconditionally
  refuses to run with `NODE_ENV=production` — fixture data has no legitimate production use, so
  unlike `db:seed:staff` this refusal has no override. It also refuses to run against a
  non-local `DATABASE_URL` host (anything other than `localhost`/`127.0.0.1`/`::1` or the
  `postgres`/`postgres_test` Docker service names) unless `ADMIN_FIXTURES_ALLOW_REMOTE_DB=true` is
  set — production is refused either way, with no override.

  `db:seed`, `db:seed:staff`, and `db:seed:admin` now load `.env` then `.env.local` — the same
  first-file-wins order `apps/api`'s own `ConfigModule` uses — instead of a bare `dotenv/config`
  that only reads `.env`. `apps/api` ships no `.env` by default, only `.env.local`, so all three
  previously required `DATABASE_URL` to be inlined by hand.

- e13c38d: Collapsed the operator list endpoints' pagination onto the constants the rest of the API already uses. Each of the five `list-*.dto.ts` files restated `page` and `limit` verbatim, with the ceiling written out as a literal `100` five times, while `apps/api/src/common/pagination.ts` had owned `MAX_LIMIT` all along for the ten non-admin modules that call `normalizePagination`. That file now also exports a `paginationQuerySchema` built from those constants, which the five DTOs extend, and the five services take their defaults from `DEFAULT_PAGE`/`DEFAULT_LIMIT` instead of repeating `1` and `20`. The schema deliberately declares no `.default()`, because that would publish a default into the OpenAPI document and move the generated contract; the query parameters this produces were captured before and after the change and are byte-identical. A new spec pins the bound through a resource schema rather than the shared one, since what is worth asserting is that extending does not lose it — checked by mutation, where a local `.max(50)` override fails it.
- de2a6ff: Fixed the root welcome endpoint answering "Welcome to undefined!" in production by greeting
  with the API's own name instead of an npm-injected variable that only exists when the process
  is started through a script runner, renamed the health/metrics/debug controller's Swagger tag
  from the misleading "Welcome" to "System", and enabled the Swagger UI's tag filter plus a
  deterministic sort order so operators can navigate the growing route list.
- 43c90ca: Edits to the built-in MODERATOR role's permissions and description now survive an API restart;
  boot only creates a built-in role that is missing. The MODERATOR template is an explicit list, so a
  permission added to the catalogue no longer joins it without a deliberate change.
- e2cfd82: Added Swagger `@ApiOperation` documentation (or an explicit `@ApiExcludeEndpoint`) to every route that was missing it — 46 routes across `me`, `discovery`, `podcasts`, `app.controller`, `users-auth`, `users`, `artists-auth`, `search`, `tracks`, `moderation`, and `infra/storage` — and corrected two artist-auth summaries that were copy-pasted from the user-auth wording. Added a unit spec (`swagger-operation-coverage.unit-spec.ts`) that walks every controller on disk and fails if a route is undocumented again.
- 4cbf8a9: Uploaded audio, HLS artifacts, covers and avatars now survive a production deploy. The API writes them under its working directory, which in the production image is `/app`, and `/app/storage` was mounted nowhere — the bytes lived in the container's writable layer and were destroyed by every `docker compose up -d` that recreated the container. The two mounts the production compose file declared, `../apps/api/uploads` and `../apps/api/public`, pointed at paths nothing in the API has ever written to. The image now creates `/app/storage` so a named volume mounted over it inherits the non-root user's ownership without a chown on the host, and the production stack mounts that volume. Existing uploads are only recoverable from the running container and must be rescued with `task prod:storage:rescue` before the deploy that lands this; see ADR-0033.
- 69bb943: Restricted API sort keys to supported fields, restored admin builds with their workspace dependencies, and refreshed the generated contract to match the API.
- 704e27e: Fixed failed sign-ins returning 500 instead of 401 on all three authentication surfaces. The
  lockout bookkeeping ran a raw `UPDATE ... SET "lockedUntil" = CASE ... ELSE NULL END`, where
  neither branch carried a type, so PostgreSQL resolved the expression to `text` and refused to
  assign it to the `timestamp(3)` column (SQLSTATE 42804). Every wrong password therefore crashed
  before the account could be locked, which also meant the brute-force lockout had never actually
  engaged. The three services now do the same work with typed Prisma writes — an atomic counter
  increment followed by a conditional deadline write — and an end-to-end spec exercises the
  counter, the lockout threshold, and the deadline it stores.
- e1a9c20: The three application production images shrank by between 35% and 94%. The web player now
  builds with Next.js standalone output file tracing, so its image carries the traced server
  instead of the whole hoisted production dependency tree, and its container runs `node
server.js` directly rather than two nested pnpm wrappers. Every production stage applies
  ownership through `COPY --chown` instead of a trailing recursive `chown`, which had been
  writing a second complete copy of the application tree into its own layer. The API image no
  longer copies the seeded audio under `apps/api/storage/private`, keeping only the `public`
  subtree its static file handler actually serves. Measured locally: web player 4.44 GB to
  265 MB, API 3.88 GB to 1.9 GB, web artists 637 MB to 412 MB.
- 2747e7a: `apps/api` now logs structured JSON via `nestjs-pino` instead of plain text through the built-in NestJS logger — existing `new Logger(context)` call sites are unaffected, only the output format and the addition of automatic per-request logging (excluding the Prometheus-scraped `/metrics` route) change. No public route, response shape or auth behavior changed.
- 2747e7a: `GET /metrics` is now backed by `prom-client` instead of a hand-rolled counter — it still serves the same route with the same bearer-token gate, but now also reports process memory, CPU and event-loop lag alongside the existing per-route HTTP request count and duration, and the duration metric is a proper histogram in seconds rather than a cumulative-milliseconds counter. No client of this route is known to exist yet, so this is not expected to be a breaking change in practice.
- 80908cf: Moved the operator panel's staff guard from individual route handlers onto the controller classes, so that forgetting it produces a too-broad role rather than an unauthenticated endpoint. Three of the five admin controllers declared `@AdminAuth(...)` per method, which meant a handler added without the decorator would have answered to anyone who found the path — nothing would have caught it, since the existing integration specs stub the guard with a role check that lets a route carrying no role metadata straight through. Routes that need a narrower role now use a new `@StaffRoles('ADMIN')`, which carries the role metadata and the 403 response but not the cookie scheme: reusing `@AdminAuth` for a narrowing applies `ApiCookieAuth` a second time and makes the generated spec list the same requirement twice, while leaving the 403 to the controller class drops it, because a method-level response declaration replaces the class's for that status rather than merging with it. The published contract is unchanged — `security`, the response codes and their descriptions were all checked to be identical before and after. A new spec walks the operator controllers found on disk and fails if any route lacks both a guard and role metadata, with the public surface named explicitly as one entry: the login route.
- 260eafb: Patched `nodemailer` (quadratic-time DoS in its address parser, GHSA-2x7j-588g-ccc2) and `sharp`
  (bundled a vulnerable libheif, GHSA-rgj7-g3m4-5g8c) to their fixed versions. Both already
  satisfied the existing `^` range in `package.json`, so only the resolved lockfile version moved.
- 24ec805: Made a bootstrap failure log the error and exit with a non-zero status instead of relying on
  Node's default unhandled-rejection behaviour, as part of enabling Biome's floating/misused
  promise lint rules.
- Updated dependencies [260eafb]
- Updated dependencies [43c90ca]
  - @bitrate/converter@2.1.0

## 1.0.1

### Patch Changes

- 0ff841a: Dropped the non-standard `local` value for `NODE_ENV`. Node tooling recognises only `development`, `production`, and `test` — Next.js warns on anything else and assigns one of the three itself, and Nest never sets the variable at all, so `local` only ever appeared as a schema default that no runtime produced. Both env schemas now accept the three standard values and default to `development`; the Sentry environment fallbacks follow.
- d373ea9: Fixed logging in leaving the user on the login page. The API issued its session cookies without a `Domain`, so they were host-only on the API's subdomain and the web apps' route guards — running on a different subdomain — never saw a session: login succeeded, the redirect to the player bounced straight back to the login page. The cookies now take an optional `COOKIE_DOMAIN` (e.g. `.bitrate.me`) and are scoped to the parent domain, logout clears them with the same attributes they were written with, and they use `SameSite=Lax` so a link followed from an email or an OAuth provider still carries the session.

## 1.0.0

### Major Changes

- adc2b7c: Copy that named Spotify is gone. The artists portal no longer reproduces Spotify for Artists'
  marketing page: `© 2026 Spotify AB` is `© 2026 Bitrate`, and the branded product names it
  borrowed — Canvas, Marquee, Discovery Mode, Loud & Clear, Showcase, Clips, Segments, Fan Study,
  Fan Support — are now plain descriptions of what each capability does, so the page no longer
  claims another company's products. A testimonial that named a real recording artist as a
  Spotify for Artists user was rewritten without her, rather than re-attributed to Bitrate.

  The landing page claimed "517.69 million+ Spotify users worldwide" — a real Spotify figure that
  would have become a fabricated claim about Bitrate. It now reads "Artists and listeners, in one
  place" and asserts no number. Two footers carried `© 2025` and `© 2026 Spotify AB`; both are
  now `© 2026 Bitrate`.

  `Spotify Premium` is `Bitrate Pro`, matching the name `design.md` already uses.

  The TOTP issuer for both user and artist two-factor auth changed from `Spotify` to `Bitrate`.
  Authenticator apps key their entries on the issuer, so codes already enrolled keep working but
  show under a second entry — enrolled users should re-scan.

  Seed data no longer ships `Spotify Clone Studios` as a publisher or `Welcome to Spotify Clone`
  as a playlist title.

- adc2b7c: Infrastructure identifiers moved off the Spotify name. The Postgres databases are now
  `bitrate`, `bitrate_shadow`, `bitrate_test`, and `bitrate_test_shadow`; the Docker network is
  `bitrate-network`; every container and container-image OS user is `bitrate-*`; the mail sender
  is `no-reply@bitrate.local`; and the admin panel's Knex data source lives in
  `bitrate_postgres_local`. The Postgres role and password the performance workflows spin up in
  CI are now `bitrate` / `bitrate_password`.

  Two identifiers break existing consumers. The Prometheus metrics `spotify_api_http_requests_total`
  and `spotify_api_http_request_duration_ms_sum` are now `bitrate_api_http_*`, so dashboards and
  alerts querying the old names stop returning data. The Redis rate-limit key prefix changed from
  `spotify:throttle:` to `bitrate:throttle:`, so counters in flight at deploy time reset and every
  client starts from a clean budget once.

  The Tauri desktop app renamed its Rust crate (`spotify-desktop` to `bitrate-desktop`, library
  `bitrate_desktop_lib`), its bundle identifier (`com.lordpluha.bitrate-desktop`), and its product
  name, which is now `Bitrate` rather than a hyphenated slug — so the produced bundle filenames
  change. Its dev-only VNC password is `bitrate`.

  Existing databases are not migrated. A running environment needs its volume recreated and the
  migrations and seed re-run.

- adc2b7c: Every workspace package moved from the `@spotify/` namespace to `@bitrate/`, the first step of
  the rebranding described in `apps/docs/docs/brand/`. Imports, `--filter` targets in `Taskfile.yml`,
  `lefthook.yml`, and the CI workflows, and the agent-layer rules under `.claude/` were updated to
  match. Documentation that narrates the removed `@spotify/tokens` and `@spotify/tokens-generator`
  packages kept the original names, because those packages never existed under the new namespace.
- cfed21e: Every API request through nginx returned 404. `main.ts` calls `setGlobalPrefix('api')`, so the
  API serves at `/api/v1/...`, while the nginx `/api` location rewrote the path to strip that
  prefix before proxying. The API is reachable from the internet again.
- 2f8bd87: One host, one application. The web player answers on the apex, the artists portal on
  `artists.<domain>`, and the API on `api.<domain>`; the path routes on the main domain are gone.

  Two of those paths were already broken. `/uploads` proxied to a route the API does not have —
  its static mount is `/static` — and `/docs` pointed at a service absent from the production
  stack. `/api` worked but duplicated what the API host now serves.

  The API host routes each URL shape explicitly rather than through one catch-all: `setGlobalPrefix`
  covers the endpoints but not Swagger or the static mount, so a blanket rewrite would have turned
  `/swagger` into a 404. Endpoints are reachable both as `/api/v1/…` and `/v1/…`, so the clients can
  drop the redundant segment when convenient.

- 41b95b9: The production API could not start. `apps/api/env.schema.ts` requires `WEB_HOST`, and
  `infra/docker-compose.prod.yaml` never passed it — the container would fail Zod validation and
  exit before serving a request. Preprod passed it all along, which is why CI never caught it.

  The service's environment moved from map form to list form so optional variables can be passed
  through by bare name. `KEY=${KEY}` gives the container an empty string when the variable is
  unset, and the optional URL and token fields are validated with `z.url()` and `.min(32)`, both
  of which reject an empty string — so writing them out in map form would have replaced a missing
  variable with an invalid one. Mail, S3, Sentry, and metrics settings now reach the container
  when they are configured and stay absent when they are not.

- 8996302: Two container defects that only a real deployment could surface.

  The API image started `apps/api/dist/main.js`, which does not exist. `env.schema.ts` and
  `prisma.config.ts` live outside `src/` and the tsconfig sets no `rootDir`, so the compiler's
  common root is the app directory and the entrypoint compiles to `dist/src/main.js`. The
  package's own `start:prod` script already pointed there; only the Dockerfile did not, so the
  container crash-looped with `MODULE_NOT_FOUND`.

  The web-artists image kept web-player's `EXPOSE 3001` and health check against port 3001 in its
  production stage, while the app starts on 3002. The container ran correctly and reported
  unhealthy forever.

- fc0ff79: Migrations could not run in production. The API image did not include `prisma.config.ts`, and
  `schema.prisma` declares a datasource with no `url` — the URL comes only from that config — so
  every Prisma command failed with "The datasource.url property is required". The image now carries
  the TypeScript config at the path Prisma looks in — the compiled output is CommonJS, which
  Prisma's config loader rejects outright.

  `task prod:migrate` and `task prod:seed` were added. The documented `task db:migrate` targets the
  preprod stack and runs `prisma migrate dev`, which generates migrations, requires a shadow
  database, and can reset the database it is pointed at — not something to aim at production.

- c6b382a: The API could not talk to a password-protected Redis. `env.schema.ts` had no `REDIS_PASSWORD`,
  and both connection sites — the BullMQ root config and the cache module's ioredis client — passed
  only host and port, while the production compose starts Redis with `--requirepass`. Every command
  came back `NOAUTH Authentication required`, so rate limiting, caching, and the job queue were all
  dead in production.

  Redis's health check hid it. `redis-cli --raw incr ping` exits 0 even when the server answers
  NOAUTH, so the container reported healthy while nothing could use it — and the probe incremented
  a key named `ping` in the live database every few seconds. It now authenticates and asserts on
  the reply.

- ff34259: Mail could not be sent from a typical VPS. The transport treated only port 465 as implicit TLS,
  so the alternative port hosts leave open when they block the standard ones — 2465 — would have
  been negotiated as plaintext and failed. Both are now recognised.

  Worth knowing when this bites: providers block outbound 25, 465, and 587 silently, so the
  connection times out rather than being refused and a mail failure presents as a hang with nothing
  in the logs and nothing in the provider's dashboard.

### Minor Changes

- 33c74bc: The published API document identifies itself correctly and no longer advertises a foreign host.

  Its title and description were read from `npm_package_name`, which npm sets only for processes it
  launches. The production image runs `node` directly, so the live document at `/swagger` called
  itself "API Documentation" and described itself as **"undefined Swagger documentation"** — the
  literal string. Both come from named constants now, and the Swagger UI page gains a real tab title.

  The server list still offered `https://spotify-clone-api-jp5z.onrender.com/` alongside
  `http://localhost:3000`, so "Try it out" on the public document pointed at a host that is not ours
  and one that is not reachable. The stale entry is gone and the deployed origin is added from
  `API_BASE_URL` when it is set.

  `setExternalDoc('@bitrate/docs', '')` emitted `externalDocs` with an empty `url`, which OpenAPI
  does not allow. It is removed until the documentation site has an address to point at.

- 9e409ce: Ten variables the API expects now actually reach it in production.

  The compose file listed neither the OAuth credentials nor six token and health settings in the api
  service's environment, so the container never received them. Verified on the running production
  container: all ten were absent. The consequences were silent — the API fell back to its schema
  defaults for token lifetimes, cookie names, the health-check timeout and the mail token flag, so
  changing any of them in `.env` did nothing at all; and Google and Facebook sign-in could not work
  in production regardless of configuration, because neither client id nor secret was passed through.

  They are declared by bare name, the convention the rest of that list already uses: an unset variable
  stays absent rather than arriving as an empty string, which the API's schema would reject.

- 10157ba: The API answers on its own host as well as at `/api` on the main domain. Both paths reach the
  same handler: the service sets a global prefix of `api`, and requests to the new host that omit
  that prefix are rewritten to add it, so `api.<domain>/v1/…` and `api.<domain>/api/v1/…` both
  work. The path route stays in place so the move needs no flag day.

  Requests from the frontends are now cross-origin, which means a CORS preflight before every
  non-simple request. The origins the API accepts come from `USER_WEB_HOST` and `ARTIST_WEB_HOST`,
  and the auth cookies stay same-site — `bitrate.me` and `api.bitrate.me` share a registrable
  domain, so `SameSite=Strict` still sends them.

- 10095e5: Every application image moved from the `node:22-alpine` base to `node:24-alpine`, matching
  the Node version CI already built and tested against. Previously CI ran on Node 24 while
  each shipped container ran Node 22, so no pipeline exercised the runtime that actually
  served traffic.
- 10095e5: Added `API_RATE_LIMIT_MAX` and `API_RATE_LIMIT_WINDOW_MS` environment overrides for the
  global throttler so a single-IP load test can measure the API instead of the rate limiter.
  Both fall back to the previous 100 requests per 60 seconds when unset or not a positive
  finite number, and neither loosens the auth-route throttle, which stays at 10 per minute.

### Patch Changes

- f72b2f0: Album endpoints returned the `AlbumTrack` join-row id in place of the track's
  own id, because the membership row was spread over the track and its `id` won.
  Every track started from an album page therefore asked the playback endpoints
  for a non-existent id and failed with a 404 on both the CMAF manifest and the
  HLS fallback. The flattening now drops the join row's id while still letting the
  album-specific `trackNumber`/`discNumber` override the track's own.
- b27c405: Swagger examples no longer embed the current time. Four fields in the liked-tracks
  response example called `new Date()` at module load, so every API boot produced a
  different OpenAPI document and therefore a different generated contract. That made
  the contract reproducible only against the exact second it was generated: even a
  freshly committed `v1.ts` would be reported as drifted on the next CI run. The
  examples now use a fixed instant, the way the neighbouring `releaseDate` already did.
- 6b707b2: Build artifacts stay out of the Docker build context, which is the same defect as the env files and
  had two visible effects.

  `.dockerignore` listed `dist/`, `build/`, `.next/` and `out/` as root-relative patterns, so they
  matched only the context root and left every app's and package's output in the context. A published
  web-player image was carrying a `.next/dev/` tree — a development build inside a production image —
  and every build shipped gigabytes to the daemon: the working tree measured 2.9 GB, of which
  `apps/desktop/src-tauri/target` alone was 1.2 GB.

  With `**/` prefixes and the Rust target directory excluded, a web-player build transfers 540 kB of
  context instead, and the resulting image has no `.next/dev` at all. Verified by building it: the
  client bundle contains `https://api.bitrate.me` and no `localhost:3000`.

- 72e98ad: Nested `.env` files are excluded from every Docker build context, and `prisma generate` no longer
  depends on one being there.

  `.dockerignore` patterns are matched against the context root, so a bare `.env` line excluded only
  `./.env` and left `apps/api/.env`, `apps/api/.env.test`, `apps/mobile/.env`, and
  `apps/web-player/.env.development` in the context of every image built with `COPY . .`. They never
  reached a production image — the final stages copy named artifacts rather than the tree — but they
  did land in the build stage, which is exported to the registry as build cache. The patterns are
  `**/.env` and `**/.env.*` now, with the example templates negated back in.

  That exclusion is what surfaced the real bug. `prisma.config.ts` read the shadow database URL as
  `process.env.SHADOW_DATABASE_URL || env('SHADOW_DATABASE_URL')` and then spread it conditionally,
  which reads as "optional" — but Prisma's `env()` throws on a missing variable rather than returning
  undefined, so the conditional could never see a falsy value and loading the config failed outright
  wherever the variable was unset. It builds locally only because a developer's `apps/api/.env` was
  being copied in; CI, which has no such file, failed. The shadow database is only used by
  `migrate dev`, and production runs `migrate deploy`, so it is read from `process.env` and genuinely
  optional now.

  `prisma generate` and the Nest build both load that config, in three stages, so the placeholder URL
  is declared once as a build argument. The two stages that are discarded set it as `ENV`, which
  covers every command in them; the production stage passes it per-command instead, so nothing lands
  in the published image's environment — verified with `docker inspect`.

- 34776a7: Each app ships a `.env.example` generated from its own schema, and the real development env files
  leave version control.

  `apps/api/.env.development` and `apps/web-player/.env.development` were tracked, so a developer
  inherited someone else's values instead of choosing their own. They are untracked now and
  `.gitignore` covers the pattern so they cannot come back by accident.

  The examples are generated from each app's `env.schema.ts` rather than copied from the files they
  replace: every variable appears, grouped by whether the app refuses to start without it, and the
  defaults shown are the schema's own. `apps/api/.env.test` stays tracked on purpose — the E2E suite
  reads it and the CI step that runs it has no environment of its own, so removing it breaks the
  pipeline rather than tidying it.

- 00ae1cc: Hardened the CodeQL-flagged file-upload and cookie call sites in `apps/api` without
  changing their behaviour: every Multer-supplied file path (track audio, track covers, user
  avatars) is now reconstructed from its own directory and server-generated filename before
  being opened or removed, rejecting any filename that would escape its directory. Short-lived
  auth cookies (`pending_2fa_token`, `oauth_state`) now set `httpOnly`/`secure` as literal
  keys at the `res.cookie()` call site instead of through a spread options object. The `access`
  auth guards for users and artists no longer perform a redundant verification of a co-present
  refresh-token cookie: that check could not be bypassed by an attacker (who simply omits the
  cookie) and only rejected legitimate requests whose unrelated refresh token happened to be
  stale.
- 208996d: The web-artists container reported unhealthy while serving correctly. Its root path answers 307
  to `/auth/login` because the portal is behind auth, and the health check demanded exactly 200.
  It now accepts any status below 500 — the check is meant to prove the server is up and routing,
  not that a given page is public.

  All three checks also lacked an error handler on the request, so a refused connection surfaced as
  an unhandled `error` event and a stack trace instead of a clean failure.

- ea3d30a: Deleting a track now actually stops it streaming. Both HLS entry points — the
  master playlist and the per-rendition assets — read the track without checking
  `deletedAt`, and the asset route checked no track state at all, so a soft-deleted
  track kept serving its full audio indefinitely while every other read path in the
  module filtered it out.

  Uploading a track no longer records a `TrackFile` row pointing at a bare multer
  filename rather than a storage key. That row survived publication, so a later
  progressive request for the source format resolved a path that does not exist and
  returned 404 for a perfectly healthy track. The `format` query parameter is now
  restricted to the supported progressive formats instead of accepting any string.

  Ranged responses omit `Content-Length` when the storage driver does not report
  one, instead of sending `0` or the literal text `undefined` alongside a non-empty
  body. Liking an already-liked playlist, or registering a device twice
  concurrently, now returns 409 instead of a generic 500.

- e7e3ab7: Error responses now carry the label that matches their status code. The exception filter seeded
  the `error` field with `Internal Server Error` and replaced it only when the exception supplied
  one of its own, so every exception that omits the field — nestjs-zod's validation exception among
  them — answered `400` under a `500` label. A rejected registration reported
  `{"statusCode":400,"error":"Internal Server Error"}`.

  The label is derived from the resolved status instead, and an exception that does supply its own
  still wins.

- f72b2f0: Track durations stopped being invented. The seeder generated a random 180-300
  second duration and used it to overwrite the real value that had already been
  read from the audio file on upload, so every seeded track was wrong by up to
  147 seconds in either direction, and instrumental versions inherited the main
  track's duration. The seeder now leaves the file-derived duration alone, and
  existing rows were recomputed from the CMAF fragment index.

  Also removed a legacy seeded track that had no audio files at all and was stuck
  in PROCESSING, and corrected a seeder log line that claimed to fall back to the
  remote source URL when a download failed — no such fallback exists, the track is
  skipped instead.

- 9ad8254: Migrations run before the new containers start, not after.

  `prod:migrate` used `compose exec api`, which needs that container already running — so migrations
  could only happen after the restart, and the new code served requests against the old schema for as
  long as they took. That is the worse of the two windows: new code is precisely what needs the new
  columns. It also made every deploy race the container's boot, which the workflow papered over with
  a six-attempt retry loop.

  The migration now runs in a throwaway container from the image just pulled, which needs nothing
  running but the database, so `prod:deploy` is pull, migrate, restart. The retry loop is gone with
  the race that caused it. Old code meeting an already-migrated schema is the safe direction, and it
  stays safe as long as migrations are additive — expand in one release, contract in a later one.

- 3c3ad99: The edge nginx owns port 80 outright, and stops naming its own version to anyone who asks.

  The image ships `conf.d/default.conf`, which sorts before the rendered `prod.conf` and was
  therefore the default server for port 80: every unrecognised `Host` got the stock nginx welcome
  page — version number included — and, more consequentially, an ACME challenge for any name not
  yet listed in `server_name` was answered by that block instead of from the webroot. That is
  exactly the moment a new subdomain's first certificate is issued, so the failure would have
  surfaced as an unexplained validation error. The HTTP block is now `default_server` and the
  image's file is mounted over with an empty one.

  `server_tokens off` removes the version from the `Server` header on every response.

- 9a05a92: nginx resolved each upstream host once at startup and cached the address for the life of the
  process, so every `docker compose up` that recreated a container left the proxy answering 502
  until someone restarted nginx by hand. Routing now goes through a variable with Docker's embedded
  resolver, which defers the lookup to request time.

  A side effect worth having: `nginx -t` used to fail with "host not found in upstream" unless the
  application containers were already running, so the configuration could not be validated on its
  own. It now checks anywhere.

- f72b2f0: OAuth redirect URIs now include the API's global prefix and version. The
  callback routes live under `/api/v1`, but the URI handed to Google and Facebook
  pointed at `/auth/oauth/<provider>/callback`, which 404s — so sign-in would have
  failed on the return leg the moment credentials were configured, for both the
  user and the artist flows.
- c4762b7: Pinned the vulnerable transitive dependencies flagged by Dependabot to their
  patched releases through pnpm overrides, and moved Next.js to 16.2.11. The
  affected packages reached the apps at runtime — multer, socket.io-parser, qs
  and body-parser in the API, dompurify and mermaid in the docs site, next in
  both web frontends — so this closes the advisories in shipped code rather
  than in tooling alone.
- 604c528: Production pulls the `:master` images rather than `:develop`.

  The compose file named the `develop` tag, so the server would have deployed whatever last landed on
  the working branch. It follows `master` now, which is what the branch protection and the existing
  pull-request flow already treat as the released state.

  The server's checkout has to be on `master` too, not only its images: the nginx templates, the
  compose file, and the Taskfile are read from the working tree rather than from any image, so a
  checkout left on `develop` deploys images built from one commit alongside configuration from
  another.

- faf3ea9: Production deploys pull the images CI publishes instead of building them on the server.

  Each app service now names its GHCR image alongside its build context, so `task prod:deploy`
  fetches and restarts in a couple of minutes where a build on that box takes twenty-odd. `build:`
  stays for local work and for the fallback `prod:build`.

  The API image also drops six dead `ENV DATABASE_URL=$DATABASE_URL`-style lines. The `ARG` feeding
  them was declared in the `base` stage, which later stages do not inherit, so each expanded to an
  empty string — and the empty string is worse than nothing: compose passes `SHADOW_DATABASE_URL` by
  bare name specifically so an unset variable stays absent, and the image was making it present. The
  placeholder `postgresql://admin:admin@…` defaults went with them; they never reached the image, but
  a credential-shaped default in a Dockerfile invites someone to start relying on it.

- a5ceca4: Split the largest source files into focused modules without changing any
  behaviour. On the server the tracks service became separate query, upload, and
  streaming services, the audio pipeline separated encoding from upload and
  publication, the WebSocket gateway handed its connection and playback state to
  a registry, social sign-in moved to its own controllers on both sides, and the
  database seeder became one seeder per step. In the player the stream loader
  separated bitrate choice and the download loop from the MediaSource lifecycle.
  In the artist app the registration form, the header submenu, and the slide
  video hook each split along their own seams.
- 34776a7: Sentry events now carry a release and an environment. The release is the deployed
  version of the API, read from `SENTRY_RELEASE`, and the environment comes from
  `SENTRY_ENVIRONMENT` rather than from `NODE_ENV` alone, so a deploy target labels
  its own events instead of relying on one variable being set correctly. Trace and
  profile sampling now follows the resolved environment for the same reason. Both
  values fall back to their previous behaviour when unset, so nothing changes for a
  container started outside the deploy workflow.
- cebd6df: Sentry now initialises before the modules it is supposed to trace.

  `import './instrument'` sat fifteen lines down, after Nest, Express, helmet and the rest. Imports
  evaluate in source order and Sentry's instrumentation patches modules as `init()` runs, so every
  module already loaded was left untraced — which is most of the ones worth tracing. The error filter
  and `SentryModule` worked, so errors were reported; HTTP and database spans were not.

  It sits in its own import block, because Biome sorts within a block but preserves block order, and
  alphabetical sorting is what had pushed it to the bottom in the first place. Verified by running
  `biome check --write` over the file afterwards.

- e0fcd01: The reverse proxy no longer lets a client choose its own IP address. `/api` was
  hardened to send `X-Forwarded-For: $remote_addr`, but `/uploads` — which also
  reaches the API — set no proxy headers at all, so a client-supplied
  `X-Forwarded-For` passed through untouched and, with `TRUST_PROXY_HOPS=1`,
  became `req.ip`. Rate-limit buckets and audit IPs were spoofable on that route.
  The remaining blocks appended the client value instead of replacing it; since
  this nginx is the outermost proxy, every block now sends `$remote_addr`.
- dad1adc: An upload's path is built from the directory the server chose, not from the one the request
  carried.

  Every field on a Multer file object arrives with the request, `path` included — Multer writes the
  file, but the object describing it is request data. The cleanup and validation paths were derived
  from `dirname(file.path)`, so a value shaped by the request reached `open()` and `rm()` even though
  the filename itself was a generated UUID.

  Both halves are now server-owned: the directory is a named constant the upload interceptor also
  writes to, and the filename is the result of `basename()`. The destination literals moved next to
  the media helpers so the interceptor and the cleanup cannot drift apart.

  An existing spec asserted the avatar cleanup deleted `/tmp/avatar.png` — the path its fixture put on
  the file object. It now asserts the file under the avatar directory, which is what the code should
  always have removed.

- Updated dependencies [adc2b7c]
- Updated dependencies [abe3615]
  - @bitrate/converter@2.0.0
  - @bitrate/ncs-parser@1.0.0

## 0.1.0

### Minor Changes

- a43dc9e: Add a StorageService driver abstraction for track audio/HLS storage, selectable via the new `STORAGE_DRIVER` env var (`s3` or `local`, defaulting to `local`). The local filesystem driver provides full feature parity with the existing S3 driver, including HTTP Range-request progressive streaming, HLS playlist/segment serving, and a signed-URL equivalent of S3 presigned URLs. S3 credentials are now only required when `STORAGE_DRIVER=s3`, so a fresh clone can boot without configuring MinIO/AWS.

### Patch Changes

- eedc147: Add adaptive HLS audio variants, resilient hls.js playback, and an atomic BullMQ conversion pipeline with versioned jobs, retries, FFmpeg timeouts, stale-job protection, cleanup, and processing statuses.
- 7aaa0f4: Fix authorization and private playlist exposure, make cache fallbacks safe, repair auth request retries and media URLs, and restore Base UI wrapper compatibility.
- Updated dependencies [eedc147]
  - @bitrate/converter@1.1.0
