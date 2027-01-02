# @bitrate/admin

## 0.11.0

### Minor Changes

- 286ccb9: The admin support section got a Knowledge gaps page: the questions the assistant answered without a help article or passed to a person, newest first, with the assistant's reply, filterable by channel, audience and language. Conversations in the operator inbox were linked from it.
- 3bbb60b: Tracks published before encryption could be encrypted without taking them off the catalogue:
  `POST /admin/tracks/reencrypt` queued a batch of them, and each job kept its track `READY`,
  wrote a generation folder of its own, swapped it in through the usual publish and then removed the
  old files. A failed re-encryption left the track playing its previous files. Tracks that could not
  be queued no longer held back the ones behind them, `GET /admin/tracks/reencrypt` counted what was
  left, and the admin catalog got an "Encrypt old tracks" button for operators with
  `tracks:reprocess`.

## 0.10.0

### Minor Changes

- 3c60cc4: Operators can now turn AI promotion on or off for an artist from the admin panel: the artist page
  shows an "AI promotion" tile with its status and, for operators with the new `artists:promotion`
  permission (administrators by default), a "Turn on / Turn off AI promotion" button. The API adds
  `PATCH /admin/artists/:id/promotion` and `promotionEnabled` on admin artist responses; the change is
  audited and takes effect on the artist's next request.

## 0.9.0

### Minor Changes

- 7502a5d: Deleted listener accounts were now really deleted: 29 days after deactivation the account and its data were removed for good, while moderation reports, audit rows and proof of accepted documents stayed without a link to the person. Listeners could delete their own account and cancel that by signing in again, operators with `users:purge` could delete one at once, and audit rows were removed after 12 months.

### Patch Changes

- 9c93c1c: Made the first load lighter. The artist portal now fetches only the active language's text, and loads session recording, the legal texts and the Markdown renderer when they are needed. The operator panel no longer ships a message compiler.

## 0.8.1

### Patch Changes

- Updated dependencies [ff9249c]
  - @bitrate/player@2.1.1

## 0.8.0

### Minor Changes

- bb4d764: Operators get a "Release changes" queue where they approve or reject each title or cover change
  an artist proposed for a published release, with a required Markdown reason for a rejection.
- cb0f4d7: Added the support inbox for operators. The admin API lists the conversations the assistant handed to a person (filtered by ticket status, channel and audience), opens one with its history, sends an operator reply and resolves the ticket, under the new `support:read` and `support:reply` permissions (also in the moderator template). The admin panel has a Support section with the inbox and a conversation page, in English and Ukrainian, with loading, empty, error and not-found states; operators without `support:reply` see the conversation read-only.

### Patch Changes

- eda20f6: Brought the web surfaces to WCAG 2.2 AA in the dark, light and dim themes, with CI gates.

  - **Tokens:** text and filled-control contrast holds in every theme, through the new
    `text-brand`, `destructive-surface` and `text-contrast-subdued` roles. A forced-colours layer
    keeps focus, selection and pressed states visible.
  - **Player:** seek and volume speak human values through the new `seekValue` and `volumeValue`
    labels.
  - **ui-react:** list items, separators and lint suppressions are fixed. A `Button`
    `loadingLabel` was added.
  - **web-player:**
    - Settings → Keyboard switches off single-key shortcuts and lists them all.
    - Arrow keys no longer steal page scrolling.
    - Every page has a title.
    - Accessible names include their visible labels.
  - **web-artists:** links in text are underlined, and the 404 page has its own surface.
  - **admin:** `<html lang>` follows the language switch, and destructive buttons meet contrast.
  - **Skip links:** added to the web-player and admin shells.
  - **axe gates:** run over ui-react stories, player layouts and the main web routes.

- Updated dependencies [eda20f6]
- Updated dependencies [118e57b]
  - @bitrate/player@2.1.0

## 0.7.0

### Minor Changes

- c2e373c: The sign-in password and the new operator's password got an eye button that shows or hides what was typed. It is labelled in English and Ukrainian.

### Patch Changes

- 3de403d: Artists can choose one to three genres for each recording in the release workspace; the readiness checklist and roadmap name recordings that still need one. The contracts include the genre catalogue endpoint and recording genres, and the admin review screen names the new missing-genre blocker.

## 0.6.2

### Patch Changes

- 7afe4c3: Fixed the staff sign-in form rejecting an autofilled address with a stray space or capitals; the address is now trimmed and lower-cased before it is checked and sent.

## 0.6.1

### Patch Changes

- 5bcfee4: Fixed operator sign-in: the panel's API calls reached the static server and failed with 405; they
  now go to the operator API, and the panel is served only through Cloudflare Access.

## 0.6.0

### Minor Changes

- 6739349: Removed the podcast vertical from the operator panel, per the music-only decision in ADR-0066. The Podcasts list and detail screens, their navigation entry and routes are gone, so `/podcasts` and `/podcasts/:id` now fall through to the not-found page. The role and staff editors no longer offer `podcasts:*` permissions, the moderation queue no longer filters by podcast or episode, and the overview's reports-by-type chart no longer shows those types. Report subjects no longer carry a parent link. Until the API removes them, podcast permissions it still stores and podcast/episode series it still reports are dropped when the panel reads them.
- fe5b6ad: Review feedback is now one Markdown message: reviewers write it in a single editor with a formatting toolbar in the admin, and artists see it formatted. The API drops the separate required-change and recommendation lists (a migration folds existing ones into the message), so this is a breaking contract change. Artists split only the master now: publishing shares and the songwriter confirmation are no longer asked for or required, and new releases start with the artist as master owner. The artist workspace also gets a submit preview, a reworked draft step and stepper, a new analytics layout, a mini player with volume in Music, release artwork on track rows, page entrance animations and interface sounds that can be turned off in Settings.

### Patch Changes

- ec6334b: The operator panel's wire types follow the music-only API contract: it no longer accepts `podcasts:*` permissions or podcast and episode report series (ADR-0066).
- fdfe873: Made CMAF the only stored audio format (ADR-0065). The worker now runs a single FFmpeg pass that
  produces the CMAF renditions; the progressive Opus files and the HLS ladder are no longer encoded
  or uploaded. Removed `GET /tracks/stream/:id`, `GET /tracks/stream/:id/hls/master.m3u8`,
  `GET /tracks/stream/:id/hls/:bitrate/:asset`, the Socket.io `AudioGateway` with its WebSocket
  guard and dependencies, and `playbackVersion` from tracks. A migration deletes non-CMAF track
  files and attempts on the removed processing steps, marks ready tracks left without CMAF
  renditions as failed, and makes the CMAF byte-index columns required.

  Admin processing diagnostics no longer list the removed `PROGRESSIVE_ENCODE`, `HLS_ENCODE` and
  `HLS_VALIDATE` steps; their DTO follows the regenerated contract.

- 0944701: The operator API moved into a process of its own (ADR-0068). `main.admin.ts` serves `/api/v1/admin/*` and the health and metrics endpoints on `ADMIN_API_PORT` (3007), and the public API process no longer registers any operator route. In production the operator API is reached only through the admin panel's own host; `api.<domain>` answers 404 for operator paths. Staff session cookies are now host-only on that host instead of spanning the parent cookie domain, and signing in, refreshing or signing out also clears the staff cookies an older session left on the parent domain, so staff sign in once more after the release. Each process publishes its own OpenAPI document: the public contract `v1.ts` no longer contains the operator paths, which moved to `admin-v1.ts`, imported as `@bitrate/contracts/admin`. Each document now declares one security scheme per session cookie, named after the cookie, instead of a single `cookie` scheme overwritten by the last one. The public API also stops allowing the admin panel's origin in CORS. The admin panel now calls the operator API on its own origin.
- Updated dependencies [bb90f3d]
- Updated dependencies [959cfa2]
  - @bitrate/player@2.0.0

## 0.5.0

### Minor Changes

- f2ff45b: Artists can now publish an approved release on Bitrate from the Launch stage, right away or as a premiere at the planned time, take it offline and publish it again. A release goes live all at once: its tracks stay hidden from listeners until every recording has been converted, then the album and tracks appear together and followers get one notification. The workspace links to the album in the player once the release is live. Admins can retry a failed publication and take a live release down; a release taken down by Bitrate cannot be republished by the artist. Artists can also delete a release draft. Track and album responses now include `publishedAt`.

### Patch Changes

- 9be2b87: Moved zod to 4.6.7, multer to 2.5.0, body-parser to 1.20.9 and 2.4.0, and undici 8 to
  8.12.2 to close the high-severity denial-of-service advisories in shipped code. nestjs-zod
  is patched so nullable fields stay nullable strings in the API contract under zod 4.6.
  ISO date-time strings validated by zod now need seconds, which `toISOString()` always has.
- Updated dependencies [f5c0dec]
- Updated dependencies [7751fcc]
- Updated dependencies [c935ab5]
- Updated dependencies [111ba2e]
- Updated dependencies [2da2be0]
- Updated dependencies [33e5f72]
  - @bitrate/player@1.2.0

## 0.4.0

### Minor Changes

- a5d2f1c: Redesigned Artists and Listeners on the glass building blocks, in English and Ukrainian. The artists list gained KPI tiles (active, verified with their share, waiting for verification, deactivated) and status and verification filter menus; the listeners list shows active and deactivated counts with email confirmation as a pill. Artist and listener pages became bentos with profile and activity tiles, the artist's tracks and albums, and the listener's history; revoke-sessions, deactivate and restore confirm inline as before, and a failed verification change now says so instead of reporting a deactivation failure.
- 74626fc: Moved the admin console onto the glass shell: a floating sidebar that collapses to a 76px rail, a centred search that opens a ⌘K / Ctrl K command palette, a top island with the current section and a profile menu (language, theme, sign out), a mobile top bar with a tab bar and menu sheet, self-hosted Inter and Unbounded fonts, an aurora background, and a 404 page with shortcuts filtered by the operator's permissions.
- 04dd591: Redesigned sign-in and the no-access screen on the glass look, in English and Ukrainian. Sign-in shows the brand, field errors in the operator's language, a spinner while signing in and a help line; the no-access screen shows who is signed in and their role, and offers Check again, which re-reads the session so a role granted meanwhile takes effect, and Sign out.
- ee02cc9: Redesigned Catalog, Albums, Playlists, Podcasts and Genres on the glass building blocks, in English and Ukrainian. Each list gained KPI tiles read from the list endpoints (pipeline states for tracks; live and taken-down counts and, for operators who can read the moderation queue, open reports for albums, playlists and podcast episodes), filter menus, a search box, phone cards and distinct empty, no-results and failed states. Track, album, playlist and podcast pages became bentos of tiles; the genre editor shows a live preview and its usage, and can delete an unused genre. Write failures, processing history, audio errors and form validation are translated too.
- b8b551c: Redesigned Moderation and Releases on the glass building blocks, in English and Ukrainian. The queues gained KPI tiles read from the list endpoints (open and in-review reports with the oldest wait; releases awaiting review and waiting on artists), filter menus, a search box for releases, phone cards, and distinct empty, no-results (with Clear filters) and failed (with Try again) states. A report and a release open as a bento of tiles; resolving or rejecting a report and approving a release or requesting changes now ask for confirmation in a dialog.
- 4b5ea5a: Redesigned Overview as a glass bento, in English and Ukrainian: Needs action (reports, releases and failed tracks the role can see, with the latest reports), Listeners and Artists with sparklines, Listens per day, Track pipeline, Reports by type, Accounts and the latest audit entries. Every tile opens an analysis panel with the range's figures and charts; the open panel and the 7/30/90-day range live in the URL. A tile whose source the operator's role cannot read shows a lock instead of a zero, and a failed range request no longer hides the rest of the page. The old `/overview/reports` page now opens the Reports by type panel. Chart axes use compact numbers (240K).
- dfa7542: Redesigned the Audit log, Roles and Staff on the glass building blocks, in English and Ukrainian. Roles gained KPI tiles (roles and how many are built in, operators holding a role, divergent holders, permissions and their areas) and shows the permission catalogue as its own tile; the role editor, the new-operator form and the operator page became bentos with account, role and permission tiles, and the permission grid names its groups. Deactivating an operator now asks for confirmation in a dialog. The audit log filters by entity type in the panel bar, shows a removable chip when it is scoped to one record, and offers Clear filters when nothing matches.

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
  - @bitrate/player@1.1.1

## 0.3.0

### Minor Changes

- ad7fb4c: Bitrate operators can now review artist release submissions. A new release review queue in the
  operator panel lists submissions oldest first. Each submission opens on its recordings with
  playable masters, its rights, credits and shares, its delivery plan and its earlier decisions.
  Operators holding `releases:review` approve a release or request changes, giving required changes
  and optional recommendations; a decision only applies to the version the operator read and is
  written to the audit log. Artists see the latest decision in their release workspace and can
  reopen a release sent back for changes, then submit it again.

### Patch Changes

- 45b94a0: Recordings on a release now have a running order. Existing recordings keep their upload order,
  new uploads go last, and artists move recordings up or down in the release workspace. The new
  order must name every recording on the draft once, so a recording added or removed meanwhile
  fails the write instead of being placed silently. The operator review page lists recordings in
  the same order.

## 0.2.0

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
- 870552b: Vendor the spartan-ng `dialog`, `select`, `tabs` and `sonner` (toast) primitives under `presentation/ui` for the upcoming admin screens.

### Patch Changes

- e87b3b2: Shrank the admin panel's initial bundle by about 240 kB (roughly 35 kB gzipped), back under its 800 kB budget. Zod is now imported as a namespace, so the build drops its unused error-message locales instead of shipping all of them on first load.

## 0.1.1

### Patch Changes

- 8da2953: Fixed production deploys failing at `task prod:deploy` with `CLOUDFLARE_TUNNEL_TOKEN is missing
a value`. The `cloudflared` service in `infra/docker-compose.prod.yaml` has no profile gate, so
  it is always part of the stack, but `deploy_reusable.yml`'s preflight and `.env`-rendering steps
  never knew the name — even with the secret already set on the `production` environment, it was
  never read or written into the rendered `.env`. Added `CLOUDFLARE_TUNNEL_TOKEN` to the required
  variable list, both steps' `env:` mappings, and the render body.

## 0.1.0

### Minor Changes

- 9e19ecd: Added the operator panel's half of three insights features backed by the already-verified API
  endpoints: the overview dashboard replaced its recent-operator-actions list with hand-written
  SVG charts (new accounts, listens, uploads by outcome, and reports filed plus their current
  status breakdown) over a 7/30/90-day range control kept in the URL, each chart backed by an
  accessible visually-hidden data table; the listener detail page gained a paginated listening
  history section; and the artist detail page gained paginated tracks and albums sections. The
  charts were then reworked to fix user-reported gaps: real x/y axes with nicely-rounded ticks
  and thinned date labels, an honest fixed-aspect layout instead of a distorting
  `preserveAspectRatio="none"`, a keyboard-accessible hover tooltip with exact values (and the
  stacked total), and a one-line description of what each chart counts, its UTC window, and its
  unit — plus a deliberate grid grouping the two reports charts together instead of leaving one
  chart alone in the row. Fixed two more reported defects: axis-label text now stays a constant
  size across every chart instead of scaling with each card's column width, chart cards in the
  same row now share a uniform height, and a hover tooltip near a card's edge can no longer widen
  the page and trigger an extra horizontal scrollbar. The standalone grid of nine raw number
  tiles above the charts was removed: each count that duplicated a chart (signups, uploads) now
  shows as a range-following headline total in that chart's own header, and every current-state
  count with no time series (the track pipeline's failed/processing/stuck, moderation's
  open/reviewing, and deactivated listener/artist counts) moved into a compact, still-linked
  status strip inside the chart card it belongs to.
- 43c90ca: Added `GET /admin/overview`, an aggregate operator landing summary behind a new `overview:read` permission: open/reviewing report counts, track pipeline counts by processing status with a stuck-upload count and its threshold, deactivated user/artist counts, signups and uploads in the trailing 7 days, and the 10 most recent audit log rows with the actor resolved. Signups and uploads are historical activity counts — a row counts if it was created inside the window, whether or not it was soft-deleted afterward — same rule for users, artists, and tracks. `overview:read` is add-only in the permission catalogue and not part of the built-in MODERATOR template — administrators reach it by identity, everyone else only once granted. The regenerated contract carries the new `AdminOverviewEntity` response shape and the `overview:read` permission literal.

  The operator panel's root route (`/`) is now this dashboard itself, gated by `overview:read`, replacing the old unconditional redirect to `/moderation` — sign-in now lands on `/` too, not a fixed screen. Every tile links to the matching filtered list where one already exists and the signed-in operator holds that list's own read permission (`/moderation`, `/catalog?status=FAILED`, and so on — the open-reports link omits `status=OPEN` since that is the moderation queue's own default); a tile whose target the operator can't reach renders as a plain count instead. Stuck tracks and deactivated accounts also render as plain counts for now, since the catalog has no "stuck" status filter and the users/artists lists have no deactivated filter yet. A new "Overview" link sits at the top of the sidebar with no section caption of its own, and an operator without `overview:read` who lands on `/` is sent to the first screen their permissions actually reach, same as any other denied route.

- f3fd92d: The operator panel now reads the regenerated `StaffEntity` contract (`roleId`, free-text `role`, and a `permissions` array) instead of the old `'ADMIN' | 'MODERATOR'` role union, and hides navigation and mutating controls the signed-in operator's permissions do not cover. Routes are gated per screen (`reports:read`, `tracks:read`, `artists:read`, `users:read`, `audit:read`); an operator denied one screen is redirected to the first they can reach, or to a new no-access page if none. Hiding is cosmetic — the API remains the sole enforcement point.
- f0762ce: Added the roles screens to the operator panel: a list of role templates with holder/divergence
  counts and the permission catalogue, and a create/edit screen with a shared permission grid.
  Built-in roles are read-only (`ADMIN`) or rename-locked (`MODERATOR`), a custom role cannot be
  deleted while operators still hold it, and API refusals (duplicate name, built-in edit, a role
  still in use) surface as specific messages instead of a generic failure.
- 0a6ea12: Rebuilt the operator panel's navigation. The rail is resizable by dragging its edge, remembers its width per browser, and collapses to a 64px icon column — by button, by dragging below a threshold, or by arrow keys on the handle, which carries a `separator` role so assistive tech announces it as resizable rather than as decoration. Destinations now carry Lucide icons and sit under section captions rather than in one flat list, and the Bitrate mark heads the rail, keeping its own gradient in every theme because a logo that restyles is a different logo.

  The navigation is data now, with three structural levels and a deliberate visual treatment each: a section is a caption plus space, not a rule, because rules between every group turn a short list into a ladder; a link marks its active state with both a filled surface and a leading rail, so it never depends on colour alone; and a nested group's children indent, drop their icons and gain a vertical guide, which is what stops subordinate rows reading as more equal destinations. Collapsed, a caption cannot shrink to an icon, so it is replaced by a hairline instead of being truncated.

- 1c50e0f: Added the staff screens to the operator panel. The directory lists operators with their role and a
  badge showing how each one's permissions differ from that role's template, with the page kept in
  the URL. Creating an operator starts from the chosen role's permissions and lets an administrator
  adjust them before saving. An operator's page edits their own permission set, or states that a
  built-in administrator holds every permission and cannot be edited individually; reassigning a role
  warns that it replaces the current set. Each refusal from the API — a protected permission, the last
  active administrator, an email or username already in use — is shown as a specific sentence.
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

- ff5c3ed: Added a working dark/light/dim theme switcher to the operator panel. A single button in the sidebar footer cycles through the three themes, sharing its silhouette with the collapse control beside it so it reads the same whether the rail is expanded or collapsed. The chosen theme is remembered per browser and applied as a class on `<html>`, matching the token-driven theme mechanism `@bitrate/ui-react` already ships. An inline script in `index.html` applies the stored theme before Angular's bundle loads, so the first paint never flashes the wrong one.
- 0ab550c: The admin track list and detail responses now expose `cover`, the track's stored cover image filename, so the operator panel can render the track's actual artwork instead of a placeholder. `<bitrate-player>` in the track detail page now shows the track's real cover art, joined from the stored filename to the API's static URL, instead of its built-in placeholder.
- 43c90ca: Added `GET /admin/tracks/:id/audio` and `HEAD /admin/tracks/:id/audio`, staff-only endpoints (`tracks:read`) that stream a READY track's highest-bitrate CMAF rendition — or the one named by `?bitrate=` — for operator playback, honoring an inclusive `bytes=` Range with 200/206/416 responses. A taken-down (soft-deleted) READY track stays playable so an operator can review it before deciding whether to restore it; a track that is missing, not READY, or has no CMAF rendition at the requested bitrate returns 404. The `HEAD` route returns the same headers with no body and no storage round-trip, so a client can probe session/rendition availability before assigning `src`. The regenerated contract carries the new `/api/v1/admin/tracks/{id}/audio` path.

  The operator panel's track detail page now plays a READY track, taken-down ones included, with a quality selector when several CMAF renditions exist. Playback never starts on its own, probes the session before assigning a source so an expired access token is refreshed first, and stops when the operator leaves the page.

- 6544783: Restructured the operator panel into four clean-architecture layers — `domain`, `application`,
  `infrastructure` and `presentation` — with repository ports as the seam between them. Business
  rules that used to live in components (how long a track may sit in processing, whether an account
  can still be deactivated) are now tested domain functions, and the API's vocabulary stops at a
  mapper instead of reaching templates. Resolving a report that already holds the target status no
  longer issues a request, so it no longer writes an audit entry saying nothing changed.
- cdd630f: Filters and the current page of every operator list now live in the URL, so a pasted or
  bookmarked link reproduces the exact view and browser history behaves. The address bar is the
  single source of truth: a screen action writes to it and an effect reads back, so nothing in the
  load path can navigate and re-trigger itself. Defaults are omitted from the query string, a
  discrete change adds a history entry while typing in a search box replaces one, and the
  moderation queue keeps its OPEN default with an explicit token for showing everything.

  Two defects in the shared list state were fixed on the way. A slower response could overwrite a
  newer one, which was harmless while only a button could start a load and is not once the URL can;
  and a deep link past the first page was silently dropped, because the page guard compared against
  a page count that is still 1 before anything has loaded.

- 7be8504: Added sortable column headers to every paginated operator list (artists, catalog, audit,
  moderation, listeners, staff). Clicking a column cycles unsorted → ascending → descending →
  unsorted, the sort is kept in the URL so it survives reload, refresh and back/forward, and
  choosing a column always resets to page one. The catalog screen keeps saying plainly when it
  is showing its attention-first default instead of a column sort, and clearing the sort
  restores that default order.
- 6a48275: Gave operators an interface again, for the first time since the Kottster panel was deleted. The API grew a `Staff` identity kept deliberately separate from `User` — `ADMIN`/`MODERATOR` roles, its own session model, no self-registration and no OAuth — behind `POST /api/v1/admin/auth/login`, `/refresh`, `/logout` and `GET /me`, guarded by a new `@AdminAuth(...roles)` decorator. `AuditLog` finally has a writer: the existing global audit interceptor now recognises a staff actor, so every operator mutation records who did what and from where instead of filing it as anonymous.

  Four operator surfaces sit behind that: the moderation queue, which finally reads the `ModerationReport` rows the API had been collecting with nothing to read them; artist management with verification and soft delete; listener management; the catalog pipeline, listing tracks by processing state with failures and longest-stuck uploads first, and a reprocess action that reuses the existing audio-processing queue rather than adding a second one; and a read-only audit log with each row's actor resolved to a username server-side. Every mutation requires `ADMIN`; reads are open to `MODERATOR` as well. No response includes a password or two-factor secret, and lists exclude soft-deleted rows by default.

  The panel itself is `apps/admin`, an Angular 22 zoneless SPA on spartan-ng, served at `admin.<domain>` behind `X-Frame-Options: DENY`. It goes through the API rather than around it, which was the condition ADR-0025 set for any replacement. Its data layer diverges from the other frontends on purpose and at some cost — `HttpClient` instead of `openapi-fetch`, no query cache at all, and request and response shapes written by hand as zod schemas because the generated contract could not describe endpoints that did not exist when the app was started.

  One thing worth knowing before the next migration: `prisma migrate dev` wanted to drop the four GIN trigram indexes that back search, because `schema.prisma` has no syntax for them and Prisma therefore reads them as drift. They were removed from the generated SQL by hand and the whole chain was replayed against an empty database to prove the indexes survive. Every future generated migration will want to drop them again — see `.claude/rules/api-rules.md`.

- 9a41ed1: Added English/Ukrainian interface language support to the operator panel: a Transloco-driven
  locale switcher in the sidebar, localized date formatting that reacts to the chosen language
  without a reload, and translated login/navigation text. A CI check now fails the build if a
  referenced translation key is missing from either language file.
- e9d556d: `@bitrate/player` now ships a real playback engine and `<bitrate-player>` UI — a shadow-DOM custom element with play/pause, seek, volume, mute, and a quality selector, driven by a framework-free engine that resolves a source lazily and never autoplays. The operator panel's track detail page replaces its native `<audio>` element with `<bitrate-player>`, resolving each play request through a `HEAD` probe so an expired session is refreshed before the audio source is assigned.

  The element's chrome now matches `apps/web-player`'s bottom player bar — cover art, title/artist, token-styled transport and volume rails — and adapts to a compact layout at a narrow shadow-root width; optional transport controls (previous, next, shuffle, repeat, like, queue, picture-in-picture, expand) render only once a host supplies the matching callback property, so the operator panel keeps exactly today's play/seek/volume/quality surface.

  Fixed: the compact layout no longer hides the quality selector or the volume control below the `36rem` container breakpoint — both stayed reachable only via hover, which made them unusable on a narrow/touch viewport. They now wrap onto their own row instead; only the total-duration readout shrinks away, keeping the elapsed time visible.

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

- 0e234c2: Bound the operator panel's zod schemas to the generated API contract, which immediately found a broken page. The catalog required `artistName` while the API has always sent `artistUsername`, so every list load threw inside `parse` and the artist column rendered its em-dash fallback; the audit log had already lost `actorName` versus `actorUsername` the same way, found by hand. Each schema now declares the slice of the entity it reads as a `Pick` of the contract type and asserts it with `satisfies`, so a renamed or retyped field is a compile error rather than a runtime failure in front of an operator, while zod stays the runtime guard and `z.infer` stays the source of the exported types. Status lists needed more than `satisfies`, which accepts a narrower union than the contract declares — a status the API grows later would have type-checked cleanly and then thrown on parse — so they are built through `contractEnum`/`coveringTuple`, which force the list to cover the union, in components as well as schemas. `@bitrate/contracts` joins the app as a devDependency, since it contributes types only.
- 0ab550c: Every API response that returns a body now declares a real, type-checked schema instead of a hand-written `$ref` string or no schema at all, so the generated OpenAPI contract no longer carries dangling references or untyped response bodies — new entities were added for the playlist detail, search, history, follow/unfollow, and 2FA-required-at-login shapes, and the artist "get current authenticated artist" endpoint was corrected to type its response as the artist entity it actually returns instead of the wrong user entity. The three modules that each declared their own `LoginDto` — admin, artist, and user auth — were renamed to `AdminLoginDto`, `ArtistLoginDto`, and `UserLoginDto`, clearing the "Duplicate DTO detected" warning Nest logged at startup and fixing two of the three login endpoints, which had been documented in the generated contract with the wrong request body shape. The admin panel's staff sign-in request DTO now binds to the renamed `AdminLoginDto` contract key. The 2FA-enrollment response (QR code and manual secret) is now a named `UserTwoFactorSetupEntity`/`ArtistTwoFactorSetupEntity` instead of an inline anonymous schema, and the admin audio stream/probe endpoints now declare their binary `audio/mp4` body and `Accept-Ranges`/`Content-Range` headers explicitly instead of relying on a bare `ApiProduces` with no schema.
- a81d71c: Fixed line-chart tooltip/cursor position drifting from the actual data point, worse toward the edges.
- 85111a0: Fixed line-chart cursor/tooltip misalignment (points now share a hover region with the point they represent, by construction) and dead space in shorter overview chart cards.
- 69bb943: Restricted API sort keys to supported fields, restored admin builds with their workspace dependencies, and refreshed the generated contract to match the API.
- f769029: Restored workspace dependency links in admin Docker builds and included the shared UI build in development web images so they run from a clean checkout.
- d3ce2f7: Moved the operator panel's configuration out of the source tree and into `.env` files. The API
  base URL no longer sits hardcoded in three `define` blocks in `angular.json`, in a fallback inside
  `api.config.ts`, and in a Dockerfile `ARG` default, and the dev-server port no longer sits in both
  `angular.json` and the package scripts. A small bridge script reads the `.env` chain — Angular has
  no `.env` support of its own — validates it, and writes the module the application imports, so a
  missing variable now fails the command that needs it by name instead of quietly producing a bundle
  pointed at localhost.
- 3a90d2e: Fixed sign-in reporting failure for correct operator credentials. `POST /admin/auth/login`
  answers 201 with no body — it only sets the two httpOnly cookies, exactly as its Swagger
  documents — but the panel parsed that empty response against the staff schema, so Zod threw and
  the login screen showed "Sign-in failed. Check the address and password, then try again." while
  the session cookies had in fact been set; reloading the page let you straight in. The signed-in
  operator is now read back from `/admin/auth/me` on the session the cookies just established, and
  the repository has specs covering the empty body, refused credentials, and a session that cannot
  be read back.
- 3a90d2e: Removed the development-only authentication bypass from the operator panel. The
  `NG_APP_AUTH_BYPASS` build-time define, the placeholder operator it injected into the session
  store, and the interceptor branch that suppressed the redirect on a failed refresh are all gone,
  so `ng serve` now goes through the real login screen and a failed token refresh always returns to
  it. Production bundles are unchanged — the flag was already hardcoded false there.
- bbfa177: Theme switcher labels are now translated (EN/UK) instead of hardcoded English.
- Updated dependencies [e9d556d]
  - @bitrate/player@1.1.0
