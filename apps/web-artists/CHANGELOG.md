# @bitrate/web-artists

## 1.11.0

### Minor Changes

- 3eeeda8: Artists can say in the promotion profile how they write about themselves (feminine, masculine or neutral), and Ukrainian and Polish translations of their posts follow it. These translations now use Claude Sonnet 5.5 by default.

### Patch Changes

- e4f9cb5: Updated the Privacy Policy (effective 30 December 2026): the promotion profile it describes now includes whether an artist writes about themselves in the feminine, masculine or neutral form. `LEGAL_VERSION` is now `2026-12-30`, so every account accepts the revised documents again at its next sign-in.
- Updated dependencies [7e99d76]
- Updated dependencies [ee2cb4f]
  - @bitrate/support-core@0.5.0

## 1.10.1

### Patch Changes

- 2b95429: Updated the microfrontend protocol packages that load the support chat (`@lordpluha/mfecp-*`) to 0.6.0.
- Updated dependencies [cc79f2f]
  - @bitrate/ui-react@1.6.1

## 1.10.0

### Minor Changes

- 00a7fbf: The support chat became its own app that the web player and the artists portal load at runtime, so a chat change no longer needs both apps released. The Support button in the artist dashboard opened the chat when it was available. The `SupportChat` component accepted a controlled `open` state, and its button and panel stayed above headers, the player, navigation and menus, and `PopoverClose` joined the popover parts.

### Patch Changes

- eb60af7: A cover, track or release-change upload rejected as too large showed an unconfirmed-upload warning instead of the "file too large" message.
- Updated dependencies [00a7fbf]
- Updated dependencies [9f6138e]
  - @bitrate/ui-react@1.6.0
  - @bitrate/support-core@0.4.0

## 1.9.5

### Patch Changes

- d03f3ed: The landing's demo assistant with canned answers is gone, and the landing now shows the real support chat. On phones its button sits above the scene bar and hides on scenes where it would cover a block, as the demo's did. The app-wide chat button stays off `/`, and scrolling inside the chat no longer changes the landing's scene.
  
  The support chat now says "The chat is temporarily unavailable. Try again later." when the support service does not answer: on a 5xx, or when no response arrives while the browser is online. Before, a server error showed "Something went wrong" and an unreachable API showed "You are offline". `failSupportTurn` takes the browser's online state, `SupportChatStatus` and `SupportChatLabels.status` gain `unavailable`, and `SupportChat` takes a `triggerClassName` for its button and marks its panel with `data-support-chat`.
- 4075d01: The social sign-in buttons no longer look broken before the documents are accepted. Google, Facebook and the other live providers stay clickable; used before the consent box is ticked, they stay on the page, show that accepting the documents is required under the box and move focus to it. Ticking the box clears the message and turns the buttons into the sign-in links as before.
- Updated dependencies [d03f3ed]
- Updated dependencies [817e4fb]
  - @bitrate/support-core@0.3.0
  - @bitrate/ui-react@1.5.0

## 1.9.4

### Patch Changes

- 488d58f: Production builds can now turn on the support assistant chat. The repository variable `SUPPORT_CHAT_ENABLED` (default `false`) is passed to the web-player build as `NEXT_PUBLIC_SUPPORT_CHAT_ENABLED` and to the web-artists build as `VITE_SUPPORT_CHAT_ENABLED`. Before, neither the build workflows nor the Dockerfiles passed the flag, so the chat could not appear on bitrate.me or artists.bitrate.me.

## 1.9.3

### Patch Changes

- c883212: Updated the Privacy Policy (effective 5 December 2026) for AI promotion. It now covers what promotion collects from artists who use it and why, Anthropic as its processor and what reaches Anthropic, that this data is kept while the artist account exists, and that AI-written plans and posts are only suggestions. `LEGAL_VERSION` is now `2026-12-05`, so every account accepts the revised documents again at its next sign-in.

## 1.9.2

### Patch Changes

- 9c93c1c: Made the first load lighter. The artist portal now fetches only the active language's text, and loads session recording, the legal texts and the Markdown renderer when they are needed. The operator panel no longer ships a message compiler.
- 8a79315: The Privacy Policy described deleting a listener account in the app, and everyone was asked to accept the new version once.

## 1.9.1

### Patch Changes

- Updated dependencies [ff9249c]
  - @bitrate/ui-react@1.4.1
  - @bitrate/player@2.1.1

## 1.9.0

### Minor Changes

- d390a4b: Added free placement and resizing from every edge and corner for Dashboard and Analytics tiles, with keyboard controls, a block tray above the grid, and a separate stacked mobile layout.
- 5540d8f: Added the AI promotion pages for artists with promotion enabled: the Promotion page lists upcoming
  plan steps across releases (this week, later, earlier) with the month's numbers and active plans,
  and the promotion profile page sets the goal, channels, weekly time, audience and voice that every
  plan starts from. The Promotion navigation item now opens the page instead of a "Coming soon"
  notice; artists without access see that it is not available yet.
- d1f6b52: Added the Promotion stage to the release workspace for artists with AI promotion enabled. It covers
  every state from "set up your profile" and "pick a release date" to generating, failed and the
  plan itself: dated steps from four weeks before to four weeks after the release, grouped by phase,
  each approved, edited, rejected, regenerated with a hint or marked done by the artist, with the
  "Created with AI" marker on AI text. POST steps open their drafts: one English master per channel
  to edit, copy or download, and Ukrainian and Polish machine translations to review, edit and rate.
  The plan summary, promotion profile and monthly AI allowance sit beside the plan, and the Launch
  stage's promotion row now opens the stage.
- 5fe366f: Artists can propose a new title, cover and recording titles for a published release from the
  music catalogue and the release page, follow each change in review, withdraw it and read why a
  change was rejected.
- c0d158d: Published the Terms of Use on the artist portal, matching the listener app: no draft banner, "(draft)" title or noindex tag, and the last placeholders filled in (account deletion, a liability clause valid under EU consumer law, Polish governing law).
- 2c2dfbf: The artists portal reported its errors to Sentry: browser and SSR server errors, route-boundary errors, request and navigation traces, and session replays with all text and input masked, sent through the portal's own origin so ad-blockers did not drop them. In the player, errors caught by a page's error screen reached Sentry too instead of only the app-wide one. The Privacy Policy now named the artists portal alongside the listener app for error monitoring and session replays.
- 72c1e2b: Added the support assistant chat to every page of the listener app and the artist portal, behind `NEXT_PUBLIC_SUPPORT_CHAT_ENABLED` / `VITE_SUPPORT_CHAT_ENABLED`, which default to off. The chat keeps its conversation for the browser session (a reload restores it, closing the tab ends it, and another account never sees it), streams each answer with its sources, and shows when an operator has taken over and picks up their replies while they hold the conversation, when the limit is reached, or when the connection fails. The texts are in English, Ukrainian and Polish.
- 46ee2f8: Made the Google and Facebook sign-in buttons work end to end. A social sign-in now links the provider to an existing account with the same, already verified email instead of refusing it, and still asks for the 2FA code when the account has it on. Every failure — a cancelled consent screen, a provider that is not configured yet, a missing or unverified email, an unverified existing account — returns the browser to the login page with an error code that both web apps explain in English, Ukrainian and Polish, instead of leaving it on a raw JSON response from the API. The artist portal now keeps the error on its login page and opens the 2FA step there after a social sign-in, where it used to land on a missing `/login/2fa` page. The web-player landing no longer carries its own Google button and consent box in the hero; social sign-in lives on the sign-in and sign-up screens only.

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

- ab3bf20: Links from the artists portal to a released album opened the Bitrate player at bitrate.me instead of `http://localhost:3001`. The production image was built without the player address and shipped the development fallback; a deployable build now refuses to start without real public addresses.
- 15c4305: The Privacy Policy now spelled out how to delete account data, for artists and listeners, including the identity received from Google or Facebook sign-in and how to remove Bitrate from those accounts.
- fb0ad2e: Updated the Privacy Policy (effective 25 November 2026) for the support assistant: what support conversations collect and why, the session storage the web chat uses, Anthropic and OpenAI as processors, Telegram as a channel the user chooses, the 90-day retention, and that the assistant's answers are automated and a person is available on request. `LEGAL_VERSION` is now `2026-11-25`, so every account accepts the revised documents again at its next sign-in.
- Updated dependencies [eda20f6]
- Updated dependencies [118e57b]
- Updated dependencies [365b735]
- Updated dependencies [20b2efb]
- Updated dependencies [67d6583]
- Updated dependencies [1e8e5f3]
- Updated dependencies [8ccab1b]
- Updated dependencies [9535870]
  - @bitrate/ui-react@1.4.0
  - @bitrate/player@2.1.0
  - @bitrate/support-core@0.2.0

## 1.8.0

### Minor Changes

- c3cb3cb: Published the Privacy Policy on the artist portal, matching the listener app. It dropped the draft banner, the "(draft)" title and the noindex tag, named the operator, listed every data processor with its region and transfer safeguard, stated retention periods, and gained a section on the data received from Google sign-in with the Google API Services User Data Policy and Limited Use statement. The other legal documents, including the Artist Agreement, stayed drafts but now carry the operator name, contact address and effective date; outside English the notice still says the texts are English-only.

## 1.7.0

### Minor Changes

- 3de403d: Artists can choose one to three genres for each recording in the release workspace; the readiness checklist and roadmap name recordings that still need one. The contracts include the genre catalogue endpoint and recording genres, and the admin review screen names the new missing-genre blocker.
- 3049aca: Both reset-password fields got the eye button that shows or hides the password, as sign-in and registration already had. The button now has a translated name (English, Ukrainian, Polish) on every password field, and the new-password fields ask the browser for `new-password` autofill.

### Patch Changes

- Updated dependencies [4817090]
  - @bitrate/ui-react@1.3.0

## 1.6.1

### Patch Changes

- 3225a00: Reworked the landing to lead visitors into the player: the header now has a GitHub link, a language switch and an always-visible "Start listening" / "Open player" button, and the brand idles in motion until hovered. The hero shows real captures of the player on a laptop and a phone in every theme, live platform totals from the new public `GET /api/v1/platform/stats` endpoint and a free · no install · open source line; the footer carries the Bitrate mark, a GitHub link and separate health for the API, the web player and the artist portal (via the new `/api/health` route). The team block became a jar of bubbles that can be opened, shaken or emptied into the footer, with up-to-date team and stack content, and the final scene's Newton's cradle can be pulled and released. Scrolling back no longer snaps the background shape. The auth screens are now fully translated (EN/UK/PL) with a guest language switch and default to the browser language; email/password sign-in now requires the legal acceptance box like sign-up, the auth panels fill the desktop height, and the mobile menu's log-out clears the player island. Artist and user pages are addressed by username, with old id links redirecting, and unknown usernames answer 404 in the API. The artist portal now sends the acceptances the artist actually ticked instead of always `true`.

## 1.6.0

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
- 1b113a3: Show responsive skeletons while workspace pages load. Add an indeterminate top progress bar
  for route navigation and active queries awaiting initial data, with a delay to avoid flashing
  on short requests and reduced-motion support.
  Render the initial progress indicator in server HTML and use visible, animated shimmer placeholders
  so loading remains apparent while client scripts download on slow connections.

### Patch Changes

- 1b113a3: Add responsive animated contributor connections and a share orbit to the landing credits scene, plus visual palette previews and native-language cards in the header popovers.
- 1b113a3: Let scrolling continue from the landing studio preview to the page. Add a soundprint orbit, artwork lighting, a review scan and publication effects to the release journey, with offscreen animation pausing and reduced motion support.
- 1b113a3: Add a contributor and share preview to the artists landing page, with responsive header navigation, language controls, and persistent light, dark, and dim themes.
- 1b113a3: Add a responsive final release invitation to the artists landing page with an animated sleeve, pointer effects, and accessible account links.
- 1b113a3: Connect the artists landing sections with a responsive abstract sound ribbon and a scroll-driven light, with a static reduced-motion version.
- 1b113a3: Recompose the landing listening preview into a compact graph, a reactive featured sleeve, audience metrics, and a separate animated track card.
- d18744d: Moved every artist-only endpoint under `/artists/` (ADR-0070). The artist workspace is now `/artists/me/...`: `/releases/**` → `/artists/me/releases/**`, `/release-tasks` → `/artists/me/tasks`, `/distribution` → `/artists/me/distribution`, and `/artist-{dashboard,analytics,music,notifications,profile,search,workspace}` → `/artists/me/{dashboard,analytics,music,notifications,profile,search,workspace}`. Account deletion is `DELETE /artists/me` instead of `DELETE /artists/:id`. The listener's followed artists moved from `GET /artists/me/following` to `GET /users/me/following/artists`. Removed the unused `POST /tracks`, `PUT /tracks/:id`, `POST /albums`, `PUT /albums/:id`, `DELETE /albums/:id` and `PUT /artists/:id`. web-artists and web-player call the new paths.
- 1b113a3: Keep the landing page studio preview in a consistent, responsive frame. Simplify the release workspace, arrange dashboard and analytics cards for the available space, and open release details inside the preview.
- 76b06e7: Fixed compilation previews and duplicate-audio checks matching the wrong original master after a
  recording was removed, signing out of saved accounts on logout, switching away from an account
  signed in past the saved-account limit, uploads into an emptied compilation, and uploads failing
  on a missing older master. A release whose recordings a compilation draft still uses can no longer
  be deleted. Top tracks reset to the first page when the period changes, read their page in one
  history scan, and sign-in pages no longer download workspace and landing styles.
- 1b113a3: Replace the landing capability cards with an interactive listening analytics section. Animate a sound wave into the chart, transition counters and track rankings across periods, and add a subtle magnetic background. Keep the layout responsive and respect reduced motion.
- 1b113a3: Open notifications in an anchored, responsive popover with an independently scrolling list, status icons and unread styling, preserving mark-all-read and release navigation.
- 1b113a3: Replace the landing page's technical pipeline with a pinned release journey. Native scrolling connects draft, review and publication through one persistent artwork, animated details and a progress timeline. Include keyboard navigation and reduced motion support.
- 1b113a3: Smooth theme and language changes with short view transitions. Respect system and workspace reduced-motion preferences, preserve immediate switching in unsupported browsers, and discard superseded animations on repeated selections.

## 1.5.0

### Minor Changes

- 6c466cc: The artist account dialog now offers the workspace language next to the appearance switch, saved to the account like the choice in Settings, and a Settings link that opens the full settings page. In Settings, a long list of signed-in devices folds to this device and the three most recent others, with "Show all devices" for the rest.
- b0555d4: The workspace language is now saved to the artist account as well as the browser. Choosing a language in Settings stores it on the account, and signing in on a device that never chose one switches the workspace to the account's language; a choice already made on a device keeps winning there.
- 59ab1ed: Translated Analytics into Ukrainian and Polish — period picker, totals and their change against the previous period, plays per day with its table, top tracks and other services — with numbers and dates formatted for the chosen language.
- aa1c3b9: Translated the dashboard into Ukrainian and Polish — the first-release prompt, current release and its next step, needs attention, your releases, coming up, recent activity and listening data — and the notification texts in the dashboard and the notifications panel, with relative times and dates in the chosen language.
- 284741d: Translated distribution into Ukrainian and Polish: the release's delivery stage (timing, territories, destinations and their states, locks), the delivery plan dialog, and the Distribution page. Country counts use each language's plural forms; store names stay as brands.
- 2cf2d33: Translated the release editing dialogs into Ukrainian and Polish — draft details, timing, rights, barcode and ISRC, contributors, credits and splits, and deleting a draft — together with every message the release API calls report, such as stale drafts, unconfirmed saves and taken identifiers. A blocked submission now points to the blockers listed in the workspace instead of repeating their count.
- d30c358: Translated release artwork and audio uploads into Ukrainian and Polish — the file pickers, drop zones and progress, upload and replace-audio dialogs, renaming and removing a track, and file-type and size checks — along with the messages the track player shows when a master cannot be played.
- f66451e: Translated the Music catalogue (tabs, filters, table, pagination, item dialog, empty states), the create-release dialog, workspace search and the workspace notice dialogs into Ukrainian and Polish. Release and track status and type names now follow the chosen language everywhere they appear, and catalogue dates use the locale's format.
- 6d4c247: Translated the public landing page and the profile editor (images, handle, country, bio, links and the live preview) into Ukrainian and Polish. Country names in the profile and the delivery plan now appear in the chosen language and are sorted by it, and account and profile errors follow the language too.
- 7feac9d: Translated submitting a release for review, withdrawing and revising it, and publishing on Bitrate — the publish dialog, premiere scheduling and cancelling, taking a release offline and publishing it again — into Ukrainian and Polish, with premiere dates in the chosen language.
- 656d1a1: Translated the release stages and their progress, the readiness roadmap, submission blockers, contributor roles, right names and the track player's quality label into Ukrainian and Polish, wherever the release workspace and the credit and split dialogs show them.
- 72f3120: Translated the release workspace into Ukrainian and Polish: the header and its next action, the draft checklist, tracks, credits and splits, rights, the readiness panel, the review and launch stages, and the page's loading and error states. Dates in the workspace follow the chosen language.
- 6b1cab0: Translated the rest of Settings into Ukrainian and Polish — account details, password reset, two-factor sign-in, signed-in devices, account deletion, notification channels, and the theme, density and motion choices — with device names and last-active dates in the chosen language.
- 62c078b: Translated the sign-in, sign-up, email verification, password reset and not-found screens and the workspace shell (navigation, header, account menu, notifications panel) into Ukrainian and Polish. Form validation messages and sign-in errors follow the chosen language too.
- 43a839f: Added interface languages to the artist workspace. Settings now has a Language panel with English, Ukrainian and Polish; the choice is saved in a cookie, so the server renders every later page in it, and before an artist picks one the workspace follows the browser's preferred supported language. This lays the translation layer only — screens move onto it in follow-up changes.
- fe5b6ad: Review feedback is now one Markdown message: reviewers write it in a single editor with a formatting toolbar in the admin, and artists see it formatted. The API drops the separate required-change and recommendation lists (a migration folds existing ones into the message), so this is a breaking contract change. Artists split only the master now: publishing shares and the songwriter confirmation are no longer asked for or required, and new releases start with the artist as master owner. The artist workspace also gets a submit preview, a reworked draft step and stepper, a new analytics layout, a mini player with volume in Music, release artwork on track rows, page entrance animations and interface sounds that can be turned off in Settings.

### Patch Changes

- ab4190b: API requests from the artist workspace now carry the workspace language in `Accept-Language`, so messages the API translates arrive in Ukrainian or Polish when the artist chose them, rather than in the browser's language.
- 301aff2: Terms of use 3.1 no longer grants listeners podcast streaming: Bitrate became music-only (ADR-0066).
- Updated dependencies [bb90f3d]
- Updated dependencies [959cfa2]
  - @bitrate/player@2.0.0
  - @bitrate/ui-react@1.2.4

## 1.4.0

### Minor Changes

- f2ff45b: Artists can now publish an approved release on Bitrate from the Launch stage, right away or as a premiere at the planned time, take it offline and publish it again. A release goes live all at once: its tracks stay hidden from listeners until every recording has been converted, then the album and tracks appear together and followers get one notification. The workspace links to the album in the player once the release is live. Admins can retry a failed publication and take a live release down; a release taken down by Bitrate cannot be republished by the artist. Artists can also delete a release draft. Track and album responses now include `publishedAt`.
- f2ff45b: The release workspace is split into four stages — Draft, Review, Deliver and Launch — each on its own screen, opening on the release's current stage. Actions that are not available yet stay visible but disabled, with the reason on hover and focus. The dashboard follows the artist design with the current release, attention items, recent releases, coming dates, activity and listening data. Release tasks are no longer part of the artist workspace: the Tasks page, the task panel and task results in search and notifications are gone. The delivery plan can now also be changed after Bitrate approves a release. Guests on public pages such as password recovery are no longer sent to the login page when the API reports them as signed out.
- f2ff45b: Accuracy is now confirmed once, by submitting the release for review, instead of in the rights form. A new release draft now credits its artist as performer, composer and lyricist with 100% of the master and publishing splits, so a solo release needs no credit or split work before review. A draft without credits, such as one created earlier, offers "I made it myself" to add the same credit in one step. Contributors can now be removed from a draft; their shares go with them. The release timing is now chosen in the draft — right away, or a premiere on a date and time in UTC — and can still be changed after Bitrate approves the release; Deliver is marked optional once approved. Select menus in the workspace keep readable options in every theme and their arrow clear of the edge.

### Patch Changes

- bd6d23a: Gave each account kind its own session cookies: `user_access_token`/`user_refresh_token` for
  the player, `artist_*` for the artists portal and `staff_*` for the admin panel. All of them
  live on the shared cookie domain, so the single `access_token`/`refresh_token` pair let a
  sign-in to one app overwrite the session of another — signing in to the admin logged the
  player out, and the other way round. The names are now fixed in code (`SESSION_COOKIE_NAMES`,
  mirrored in `@bitrate/contracts`) and `ACCESS_TOKEN_NAME`/`REFRESH_TOKEN_NAME` are gone.
  Existing sessions sign in once more; the old shared cookies are cleared on the next sign-in
  or sign-out.
- 9be2b87: Moved zod to 4.6.7, multer to 2.5.0, body-parser to 1.20.9 and 2.4.0, and undici 8 to
  8.12.2 to close the high-severity denial-of-service advisories in shipped code. nestjs-zod
  is patched so nullable fields stay nullable strings in the API contract under zod 4.6.
  ISO date-time strings validated by zod now need seconds, which `toISOString()` always has.
- Updated dependencies [f5c0dec]
- Updated dependencies [7751fcc]
- Updated dependencies [c935ab5]
- Updated dependencies [111ba2e]
- Updated dependencies [2da2be0]
- Updated dependencies [9be2b87]
- Updated dependencies [33e5f72]
  - @bitrate/player@1.2.0
  - @bitrate/ui-react@1.2.3

## 1.3.1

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
  - @bitrate/ui-react@1.2.2

## 1.3.0

### Minor Changes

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
- 7494aaa: The artists portal's public page no longer copies Spotify for Artists. The old page reproduced its structure, copy, product names (Campaign Kit, Marquee, Showcase, Discovery Mode, Canvas, Countdown Pages, Loud & Clear), blog images, and photos and videos of real artists; all of it is gone, together with its mega-menu header, footer and the non-functional language switcher. The new page says what the workspace does today — release workspace, tasks, distribution plan, analytics — with sign-up and log-in, on Bitrate's own artwork. In ui-react, `PlayIcon` and `SavedSongIcon` default to Bitrate purple instead of Spotify green, the Storybook stories use Bitrate album covers instead of four Spotify advertising posters, and unused payment-method icons were removed. web-player no longer serves those posters from `/images/banner-*.jpg`.
- acf3455: Artists can switch notification categories (tasks and deadlines, Bitrate review, delivery and
  release) off for the in-app notification center from Settings → Notifications. Switched-off
  categories are no longer queried or shown there; the dashboard still lists anything that needs
  action. Email and push are shown as not sent yet instead of offering settings that do nothing.
- 57ce6cb: Add the delivery plan and Distribution page, and the returning-artist dashboard. Artists
  plan which stores (Spotify, Apple Music, YouTube Music, Amazon Music, Deezer, TIDAL) and
  which territories a draft release goes to; saving a plan sends nothing. Each store reports
  an honest state: Not connected while no distribution partner is connected, and Pending,
  Live, Failed or Taken down only once a partner reports it. Behind this is one distribution
  adapter interface with a not-connected default and the documented delivery state machine,
  ready for a confirmed partner. The dashboard now shows, once a release exists, the current
  release with its remaining steps, items needing attention, next tasks, catalogue counts,
  upcoming planned dates and an analytics placeholder that never shows invented numbers.
- 60b0f46: Artwork and track upload dialogs accepted a file dragged onto them, alongside the Choose file
  button. A dropped file went through the same format and size checks, and a drop during an
  upload in progress was ignored instead of opening the file in the browser.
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

- 48da82c: Add a release roadmap to the release workspace. It shows each step from draft details,
  artwork, tracks with audio, credits and rights and splits through submission, Bitrate
  review and store delivery, marks what is done, what is next and what is left, and links to
  the section that resolves each step. It is derived from the saved release, so it always
  reflects the real stage. The release timeline now also reports the actual review and
  release status.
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
- febc8c9: Settings → Appearance now offers a compact density and a reduced-motion option next to the theme.
  Both are saved in the browser, applied before the page paints, and only affect the artist
  workspace.
- b394751: Make the workspace search global. Besides the workspace sections, now including Profile
  and Settings, it finds the artist's releases, tracks and tasks by title as you type and
  opens the matching release workspace, or the Music tracks view for a track outside a
  release. The API answers at most five results per group and never returns deleted items.

### Patch Changes

- Updated dependencies [7494aaa]
  - @bitrate/ui-react@1.2.1

## 1.2.0

### Minor Changes

- 5b1870d: **Breaking (released as minor while the product is on 0.x):** clients that register users or artists, or upload tracks and albums, must now send the acceptance fields and `rightsConfirmed: true`.

  Registration now requires accepting the legal documents. The API rejects user and artist registration (and the creation of new accounts through Google or Facebook sign-in) unless the Terms of Use, Community Guidelines and Privacy Policy, and for artists the Artist Agreement, are accepted, and it stores the accepted revision and time on the account. The web player and artist apps show the matching required checkboxes and a notice next to the social sign-in buttons, and publish the draft legal documents under /legal/<document>; ui-react gains a Checkbox component.

  Uploading a track or creating an album now requires `rightsConfirmed: true` and stores the Artist Agreement revision and time on the track or album; replacing a track's audio requires it too. `GET /auth/me` reports `legalAcceptanceRequired`, and `POST /auth/legal/accept` records the current revision, which the web player's blocking dialog uses for accounts that never accepted or accepted an older revision. The legal pages now include a Complaints and reports page, and the registration checkboxes link the Terms of Use, Community Guidelines and Privacy Policy in a new tab.

### Patch Changes

- Updated dependencies [5b1870d]
  - @bitrate/ui-react@1.2.0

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

- 7cbe380: Moved the artists portal off Next.js App Router onto TanStack Start with server rendering. Routes now live in `src/routes/`, and metadata and icons are declared in the root route's head instead of Next's file conventions. The edge `middleware.ts` was dropped rather than ported: its `PROTECTED_PREFIXES` list was empty, so it redirected nobody, and porting a no-op would have shipped dead code — what it knew about the guard (server-side cookie read, the `REFRESH_TOKEN_NAME` default, the `?next=` redirect) is written down in the app README for whoever builds the dashboard. Three things changed underneath that are easy to miss: the client reads `VITE_API_URL` because Vite only exposes `VITE_`-prefixed variables to the bundle and inlines them at build time, so the deployment variable is mapped at the Dockerfile, compose and CI boundary while keeping its shared `NEXT_PUBLIC_API_URL` name for the web player; nginx now proxies `/assets/` rather than `/_next/static/`, without which every stylesheet and chunk would have gone through the page rate limit; and the Nitro Vite plugin is what turns the build into a runnable server, since plain `vite build` emits a fetch handler that exits immediately under `node`. Validation moved from zod 3 to zod 4 using `.pipe(z.email())` rather than the deprecated `.email()` chain, which keeps an empty field answering "Email is required" instead of "invalid email", and the portal gained its first tests: four layers behind four independent configs — 18 Vitest unit cases, 9 integration cases, 4 Playwright route flows and 4 visual baselines, over half of them negative paths. The screenshot layer runs against the production build rather than the dev server, so no devtools overlay is baked into a reference image, and every Playwright spec navigates through a helper that waits for hydration: Start streams real markup, so a field is typable seconds before React owns it and hydration then discards whatever was typed — which surfaces as "Email is required" on an address you just filled. The portal also gained a real 404 page: Next answered an unknown path with its own built-in screen, so one was never written down here, and TanStack Router has none worth shipping — it warns on the first miss and renders a bare paragraph. And `pnpm start` now pins PORT=3002; without it Nitro defaults to 3000 and the portal quietly takes the API's port.

### Patch Changes

- d1f8e04: Bumped `@tanstack/react-query`/`@tanstack/react-query-devtools` from 5.101.0 to 5.103.1 and `lucide-react` from 1.18.0 to 1.47.0 across the web apps and the shared component library, keeping a single resolved copy of each in the lockfile. The `Spinner` and loading `Button` now render an additional `lucide-loader-2` class alongside `lucide-loader-circle` on the loading icon, a cosmetic side effect of the lucide-react upgrade with no visible change.
- f769029: Restored workspace dependency links in admin Docker builds and included the shared UI build in development web images so they run from a clean checkout.
- e1a9c20: The three application production images shrank by between 35% and 94%. The web player now
  builds with Next.js standalone output file tracing, so its image carries the traced server
  instead of the whole hoisted production dependency tree, and its container runs `node
server.js` directly rather than two nested pnpm wrappers. Every production stage applies
  ownership through `COPY --chown` instead of a trailing recursive `chown`, which had been
  writing a second complete copy of the application tree into its own layer. The API image no
  longer copies the seeded audio under `apps/api/storage/private`, keeping only the `public`
  subtree its static file handler actually serves. Measured locally: web player 4.44 GB to
  265 MB, API 3.88 GB to 1.9 GB, web artists 637 MB to 412 MB.
- Updated dependencies [d1f8e04]
- Updated dependencies [d1f8e04]
  - @bitrate/ui-react@1.1.0

## 1.0.1

### Patch Changes

- 0ff841a: Upgraded both Next.js apps to 16.3.4. The release removed `experimental.turbopackMemoryLimit`, which the web player used to cap Turbopack's dev cache; it has no replacement, so disabling the Turbopack filesystem cache is now the only lever there.
- 5b8c7e0: Fixed the artists portal middleware redirecting every visitor to the login page. The guard denied access by default and its exemption list omitted the landing page and the reset-password route, so the portal's only real page was unreachable without a session. It now gates an explicit list of authenticated routes instead, leaving the landing, the auth flows, and static assets public.

## 1.0.0

### Major Changes

- 1fa5d3a: The artists portal moved from `/artists` on the main domain to its own host. Neither Next.js app
  sets `basePath`, so both request their build output from `/_next/…` — under path routing the
  portal's assets were resolved against the web player, which does not have them, and the portal
  loaded without any of its JavaScript.

  Its routes live in their own nginx snippet with build output outside the page rate limit, and
  `ARTIST_WEB_HOST` must point at the new host so the API accepts it as a CORS origin.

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

- adc2b7c: Every workspace package moved from the `@spotify/` namespace to `@bitrate/`, the first step of
  the rebranding described in `apps/docs/docs/brand/`. Imports, `--filter` targets in `Taskfile.yml`,
  `lefthook.yml`, and the CI workflows, and the agent-layer rules under `.claude/` were updated to
  match. Documentation that narrates the removed `@spotify/tokens` and `@spotify/tokens-generator`
  packages kept the original names, because those packages never existed under the new namespace.
- 208996d: The web-artists container reported unhealthy while serving correctly. Its root path answers 307
  to `/auth/login` because the portal is behind auth, and the health check demanded exactly 200.
  It now accepts any status below 500 — the check is meant to prove the server is up and routing,
  not that a given page is public.

  All three checks also lacked an error handler on the request, so a refused connection surfaced as
  an unhandled `error` event and a stack trace instead of a clean failure.

- 8996302: Two container defects that only a real deployment could surface.

  The API image started `apps/api/dist/main.js`, which does not exist. `env.schema.ts` and
  `prisma.config.ts` live outside `src/` and the tsconfig sets no `rootDir`, so the compiler's
  common root is the app directory and the entrypoint compiles to `dist/src/main.js`. The
  package's own `start:prod` script already pointed there; only the Dockerfile did not, so the
  container crash-looped with `MODULE_NOT_FOUND`.

  The web-artists image kept web-player's `EXPOSE 3001` and health check against port 3001 in its
  production stage, while the app starts on 3002. The container ran correctly and reported
  unhealthy forever.

### Minor Changes

- 73bda26: The artists portal has real page metadata, and both apps hand iOS an icon it can actually use.

  Its browser tab read `@bitrate/artists` and its description was still `Generated by create next
app` — the string Next's template ships, which is what a search result or a shared link would have
  shown. Both now come from a `SITE_NAME`/`SITE_DESCRIPTION` pair mirroring the web player's, and the
  title gains the same `%s · Bitrate for Artists` template so nested pages read correctly.

  Both apps declared `apple-touch-icon` as the SVG. iOS ignores an SVG there and screenshots the page
  instead, so adding either to a Home Screen produced a thumbnail of the page rather than the mark;
  they point at `apple-icon.png` now.

- ebcb82d: The Bitrate mark replaces the previous product's logo everywhere it was still rendering.

  `assets/icons/logo-icon.svg` now holds the supplied vector, so `LogoIcon` carries the real mark
  and every screen that already used it — six auth screens across both apps — picked it up without
  a call-site change. svgr expands the gradient's six stops into props with the designer's values as
  defaults, which means the two screens passing `primaryColor="#FFF"` would have recoloured only the
  first stop into a white-to-purple ramp; they now render the mark as designed.

  Removed: `spotify-logo.svg`, `logo.svg`, `artistlogo-icon.svg`, `footer-logo.png`, and the
  `SpotifyLogo`, `Logo`, and `ArtistlogoIcon` components generated from them. **`SpotifyLogo` and
  `ArtistlogoIcon` are no longer exported** — the header, both footers, and the artists lockup render
  `LogoIcon` instead. The header's accessible name also read "Spotify Home".

  The wordmark is not in this change. It exists only as pixels inside the social cards, so the
  lockups render the mark alone until a vector arrives; the slots are square rather than 112×32.

  Every icon — the multi-size favicon, `apple-icon`, and the PNG manifest icons — is rasterised from
  that vector now instead of cut from the social card, and both apps also serve `icon.svg` directly
  for browsers that prefer it.

- 10095e5: Every application image moved from the `node:22-alpine` base to `node:24-alpine`, matching
  the Node version CI already built and tested against. Previously CI ran on Node 24 while
  each shipped container ran Node 22, so no pipeline exercised the runtime that actually
  served traffic.
- b6e5b2b: Both apps now carry the Bitrate mark as their icon, and the artists portal's primary action is
  the brand purple.

  The tab icon was a 32×21 crop of the mark — the wrong aspect ratio, no ground, and unreadably
  soft at any size a browser actually renders. It is replaced by a multi-size favicon (16/32/48),
  an `apple-icon`, and PNG manifest icons, all cut from the mark in the social card. This also
  retires `public/icon.svg`, which the PWA manifest still pointed at and which still held the
  previous product's mark rather than ours.

  The artists portal painted its submit buttons and the registration progress bar with a fixed
  `green-400` from the palette instead of the `primary` role, so repointing the brand colour to
  purple never reached them — they stayed mint green through the whole rebrand. They use the
  `primary` Button variant now, which also gives them the hover and active states the fixed fill
  had no way to express. The OAuth buttons keep their white `artistCard` variant. The browser tab
  also read `@bitrate/artists`, the raw package name.

### Patch Changes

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

- c4762b7: Pinned the vulnerable transitive dependencies flagged by Dependabot to their
  patched releases through pnpm overrides, and moved Next.js to 16.2.11. The
  affected packages reached the apps at runtime — multer, socket.io-parser, qs
  and body-parser in the API, dompurify and mermaid in the docs site, next in
  both web frontends — so this closes the advisories in shipped code rather
  than in tooling alone.
- a5ceca4: Split the largest source files into focused modules without changing any
  behaviour. On the server the tracks service became separate query, upload, and
  streaming services, the audio pipeline separated encoding from upload and
  publication, the WebSocket gateway handed its connection and playback state to
  a registry, social sign-in moved to its own controllers on both sides, and the
  database seeder became one seeder per step. In the player the stream loader
  separated bitrate choice and the download loop from the MediaSource lifecycle.
  In the artist app the registration form, the header submenu, and the slide
  video hook each split along their own seams.
- 3c3ad99: Corrected the deployment URLs baked into the published container images. CI built both
  frontends against `http://localhost:3000` and a stale pre-rebrand Vercel host (web-player)
  or no API URL at all (web-artists), and because `next build` inlines every `NEXT_PUBLIC_*`
  value into the client bundle, no published image could ever reach the production API. The
  build now defaults to the real origins and keeps the Actions variables as an override.
- 10095e5: Every component now paints with design tokens instead of Tailwind's built-in colour scales.
  Twenty-two of the twenty-nine `ui-react` components were styled with `slate-*` greys, which
  the token pipeline never sees: `gen:tokens` does not emit them and `:root.light` never
  overrides them, so those components ignored the theme toggle entirely. They were also using
  the `dark:` variant, which compiles to a `prefers-color-scheme` media query in this repo and
  therefore followed the operating system rather than the theme the app had applied — a light
  app on a dark desktop rendered dark menus, inputs, and tooltips.

  Both are gone. Components now use semantic roles (`bg-muted`, `text-muted-foreground`,
  `border-border`, `ring-ring`, `bg-primary`, `bg-destructive`, `bg-popover`), the library
  sidebar's cover washes use the previously unused `chart-1`…`chart-5` decorative roles, and
  no first-party UI source carries a `dark:` variant. Four latent defects surfaced and were
  fixed along the way: the secondary button painted dark text on a dark fill in the light
  theme, `text-textContrast` named a CSS variable that does not exist so the contrast input and
  contrast button had no text colour at all, and `input-group` and `kbd` each carried a
  doubled `dark:dark:` prefix that produced a dead class.

  A new `pnpm check:tokens` gate fails the build on any stock Tailwind colour in
  `apps/web-player/src`, `apps/web-artists/src`, or `packages/ui-react/src`, so the regression
  cannot return silently.

- 1d8f9d2: Fixed the registration page's Google and Facebook buttons, which previously had no handler or href and did nothing when clicked; they now link to the same OAuth endpoints the login page uses. Removed the duplicated `/auth/*` route stubs (`/auth`, `/auth/login`, `/auth/registration`, `/auth/forgot-password`), which only redirected to the equivalent flat routes, and updated `middleware.ts` to redirect unauthenticated requests to the flat `/login` route directly instead of through the removed `/auth/login` stub.
- Updated dependencies [adc2b7c]
- Updated dependencies [ebcb82d]
- Updated dependencies [adc2b7c]
- Updated dependencies [10095e5]
- Updated dependencies [a2c7d43]
- Updated dependencies [a57b74d]
- Updated dependencies [f72b2f0]
- Updated dependencies [fcfda6d]
- Updated dependencies [e4c56e0]
- Updated dependencies [c92e9fc]
- Updated dependencies [10095e5]
- Updated dependencies [10095e5]
- Updated dependencies [10095e5]
  - @bitrate/ui-react@1.0.0

## 0.1.1

### Patch Changes

- Updated dependencies [7aaa0f4]
  - @bitrate/ui-react@0.0.2
