# @bitrate/web-player

## 1.13.1

### Patch Changes

- 2cc0dfa: Errors thrown inside the Obscura headless scraper are no longer reported to Sentry.
- e4f9cb5: Updated the Privacy Policy (effective 30 December 2026): the promotion profile it describes now includes whether an artist writes about themselves in the feminine, masculine or neutral form. `LEGAL_VERSION` is now `2026-12-30`, so every account accepts the revised documents again at its next sign-in.
- Updated dependencies [7e99d76]
- Updated dependencies [ee2cb4f]
  - @bitrate/support-core@0.5.0

## 1.13.0

### Minor Changes

- f5e1c82: Added the support chat and notifications to the landing's system status panel, and fixed the artist portal showing as unreachable there in production. On phones the panel now has a background and stays on screen.

### Patch Changes

- 2b95429: Updated the microfrontend protocol packages that load the support chat (`@lordpluha/mfecp-*`) to 0.6.0.
- Updated dependencies [cc79f2f]
  - @bitrate/ui-react@1.6.1

## 1.12.0

### Minor Changes

- 00a7fbf: The support chat became its own app that the web player and the artists portal load at runtime, so a chat change no longer needs both apps released. The Support button in the artist dashboard opened the chat when it was available. The `SupportChat` component accepted a controlled `open` state, and its button and panel stayed above headers, the player, navigation and menus, and `PopoverClose` joined the popover parts.

### Patch Changes

- Updated dependencies [00a7fbf]
- Updated dependencies [9f6138e]
  - @bitrate/ui-react@1.6.0
  - @bitrate/support-core@0.4.0

## 1.11.0

### Minor Changes

- a7b2325: Recommended tracks showed why they were picked. Listeners could start a radio station from a track's menu, and with the new Autoplay setting similar tracks played on when a list ended. The now-playing view listed similar tracks. After sign-in a listener was offered a skippable taste picker, also reachable from Settings → Your taste. Impressions of and actions on recommended tracks were reported in batches.

### Patch Changes

- d03f3ed: The landing's demo assistant with canned answers is gone, and the landing now shows the real support chat. On phones its button sits above the scene bar and hides on scenes where it would cover a block, as the demo's did. The app-wide chat button stays off `/`, and scrolling inside the chat no longer changes the landing's scene.
  
  The support chat now says "The chat is temporarily unavailable. Try again later." when the support service does not answer: on a 5xx, or when no response arrives while the browser is online. Before, a server error showed "Something went wrong" and an unreachable API showed "You are offline". `failSupportTurn` takes the browser's online state, `SupportChatStatus` and `SupportChatLabels.status` gain `unavailable`, and `SupportChat` takes a `triggerClassName` for its button and marks its panel with `data-support-chat`.
- 4075d01: The social sign-in buttons no longer look broken before the documents are accepted. Google, Facebook and the other live providers stay clickable; used before the consent box is ticked, they stay on the page, show that accepting the documents is required under the box and move focus to it. Ticking the box clears the message and turns the buttons into the sign-in links as before.
- Updated dependencies [d03f3ed]
- Updated dependencies [817e4fb]
  - @bitrate/support-core@0.3.0
  - @bitrate/ui-react@1.5.0

## 1.10.2

### Patch Changes

- 488d58f: Production builds can now turn on the support assistant chat. The repository variable `SUPPORT_CHAT_ENABLED` (default `false`) is passed to the web-player build as `NEXT_PUBLIC_SUPPORT_CHAT_ENABLED` and to the web-artists build as `VITE_SUPPORT_CHAT_ENABLED`. Before, neither the build workflows nor the Dockerfiles passed the flag, so the chat could not appear on bitrate.me or artists.bitrate.me.

## 1.10.1

### Patch Changes

- c883212: Updated the Privacy Policy (effective 5 December 2026) for AI promotion. It now covers what promotion collects from artists who use it and why, Anthropic as its processor and what reaches Anthropic, that this data is kept while the artist account exists, and that AI-written plans and posts are only suggestions. `LEGAL_VERSION` is now `2026-12-05`, so every account accepts the revised documents again at its next sign-in.

## 1.10.0

### Minor Changes

- d2e14f6: Listeners could delete their own account in the settings, and keep it by logging in again before it was gone.
- fe1d4db: Artists and releases got public pages that open without an account and that search engines can index; a shared player link led a signed-out visitor there instead of to login. The landing page, the sitemap and `robots.txt` carried complete search metadata, `llms.txt` described the site to AI assistants, and an unknown URL answered 404 instead of redirecting to login.
- 23f45d1: The landing page got Polish and Ukrainian versions with their own addresses, `/pl` and `/uk`, so search engines can list it in each language. The language switcher opened the matching address.
- 9195cb5: Listeners could mark a track or an artist "Not interested" and leave a track or a playlist out of their taste.

### Patch Changes

- 801caf5: Changing the language on the landing page did nothing when the page moved to another scene before the new language loaded.
- 8a79315: The Privacy Policy described deleting a listener account in the app, and everyone was asked to accept the new version once.

## 1.9.1

### Patch Changes

- b4b2d9a: Fixed the player header's Log in and Sign up for visitors without a session: they now open the designed full-screen login and registration pages instead of the old sign-in and sign-up dialogs, whose white card left the consent text invisible. The unused dialogs were removed.
- c2b643e: Fixed the landing demo's "Night Signal" track turning up in the real player: going from the landing straight into the app, or logging in, no longer restores the demo track. The landing demo now plays in a player store of its own and never touches the listener's player or saved session.
- Updated dependencies [ff9249c]
  - @bitrate/ui-react@1.4.1
  - @bitrate/player@2.1.1

## 1.9.0

### Minor Changes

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

- e849b33: The player reported every finished play to the recommendation system: how much was actually heard (seeking and pauses did not count), whether the track completed, was skipped or was stopped by leaving the page, and the album, artist, playlist or library it came from. Plays heard for under a second were not reported.
- 993e5fb: An artist's page now shows a countdown tile for an upcoming release when the artist approved a
  countdown in their promotion plan: the cover, the title, the release date and the days left, with
  Follow. It disappears when the release goes live and never shows the release's tracks.

  A "New release" notification now quotes the artist's message when the artist approved one in
  their promotion plan, marked "Created with AI" when AI wrote it.

- ff65bc6: Published the Terms of Use. The page dropped the draft banner, the "(draft)" title and the noindex tag, and its last placeholders were filled in: how to delete an account, a liability clause that keeps every limit EU consumer law requires, and Polish governing law with the consumer's right to sue at home.
- 72c1e2b: Added the support assistant chat to every page of the listener app and the artist portal, behind `NEXT_PUBLIC_SUPPORT_CHAT_ENABLED` / `VITE_SUPPORT_CHAT_ENABLED`, which default to off. The chat keeps its conversation for the browser session (a reload restores it, closing the tab ends it, and another account never sees it), streams each answer with its sources, and shows when an operator has taken over and picks up their replies while they hold the conversation, when the limit is reached, or when the connection fails. The texts are in English, Ukrainian and Polish.
- f575dcc: Web-player played encrypted tracks (ADR-0077): the manifest schema kept each rendition's
  encryption and accepted a clear and an encrypted rendition of one bitrate, encrypted byte ranges
  were requested with `?encrypted=1`, and ClearKey licence requests went to
  `POST /tracks/:id/license` with the track's play session, reopening an expired session once.
- 46ee2f8: Made the Google and Facebook sign-in buttons work end to end. A social sign-in now links the provider to an existing account with the same, already verified email instead of refusing it, and still asks for the 2FA code when the account has it on. Every failure — a cancelled consent screen, a provider that is not configured yet, a missing or unverified email, an unverified existing account — returns the browser to the login page with an error code that both web apps explain in English, Ukrainian and Polish, instead of leaving it on a raw JSON response from the API. The artist portal now keeps the error on its login page and opens the 2FA step there after a social sign-in, where it used to land on a missing `/login/2fa` page. The web-player landing no longer carries its own Google button and consent box in the hero; social sign-in lives on the sign-in and sign-up screens only.

### Patch Changes

- 15c4305: The Privacy Policy now spelled out how to delete account data, for listeners and artists, including the identity received from Google or Facebook sign-in and how to remove Bitrate from those accounts.
- fb0ad2e: Updated the Privacy Policy (effective 25 November 2026) for the support assistant: what support conversations collect and why, the session storage the web chat uses, Anthropic and OpenAI as processors, Telegram as a channel the user chooses, the 90-day retention, and that the assistant's answers are automated and a person is available on request. `LEGAL_VERSION` is now `2026-11-25`, so every account accepts the revised documents again at its next sign-in.
- 4c01c83: Track, album and playlist responses no longer required `audioUrl`, and the player stopped
  rewriting it to the removed `/tracks/stream/:id` route; playback already went through play
  sessions, so nothing changed for listeners.
- 2c2dfbf: The artists portal reported its errors to Sentry: browser and SSR server errors, route-boundary errors, request and navigation traces, and session replays with all text and input masked, sent through the portal's own origin so ad-blockers did not drop them. In the player, errors caught by a page's error screen reached Sentry too instead of only the app-wide one. The Privacy Policy now named the artists portal alongside the listener app for error monitoring and session replays.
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

- 592b36d: Published the Privacy Policy. It dropped the draft banner, the "(draft)" title and the noindex tag, named the operator, listed every data processor with its region and transfer safeguard, stated retention periods, and gained a section on the data received from Google sign-in, with the Google API Services User Data Policy and Limited Use statement that Google's OAuth brand verification asks for. The other legal documents stayed drafts but now carry the operator name, contact address and effective date.

## 1.7.0

### Minor Changes

- fac2eef: The landing works on phones and short laptops and leads more visitors into the player. It is nine scenes instead of eleven. On a phone each scene fits one screen: the copy sits on top and the main block fills the rest, scrolling inside it, and a swipe past the block's end moves on. A bottom bar keeps "Start listening — it's free" and a next-scene button within thumb reach. On short laptops (1366×768, 1280×720) the scenes are fitted to the width and the page scrolls, instead of everything being drawn small. Each demo scene links to the player. Every button and link in the web player now shows the pointer cursor.

  Registration asks for one password, and the landing's main button reads "Start listening free" with a one-step Google sign-in under it (behind the consent box). The hero shows platform totals only once they are large enough, and the partners scene no longer implies partners Bitrate does not have.

  A FAQ scene answers the usual questions before the last call to action, and the scenes are reordered to lead with the listening loop and devices.

- 1e27823: The sign-in and sign-up pages and both reset-password fields got the eye button that shows or hides the password, as the auth modals already had. The button is labelled in English, Ukrainian and Polish.

### Patch Changes

- Updated dependencies [4817090]
  - @bitrate/ui-react@1.3.0

## 1.6.0

### Minor Changes

- 3225a00: Reworked the landing to lead visitors into the player: the header now has a GitHub link, a language switch and an always-visible "Start listening" / "Open player" button, and the brand idles in motion until hovered. The hero shows real captures of the player on a laptop and a phone in every theme, live platform totals from the new public `GET /api/v1/platform/stats` endpoint and a free · no install · open source line; the footer carries the Bitrate mark, a GitHub link and separate health for the API, the web player and the artist portal (via the new `/api/health` route). The team block became a jar of bubbles that can be opened, shaken or emptied into the footer, with up-to-date team and stack content, and the final scene's Newton's cradle can be pulled and released. Scrolling back no longer snaps the background shape. The auth screens are now fully translated (EN/UK/PL) with a guest language switch and default to the browser language; email/password sign-in now requires the legal acceptance box like sign-up, the auth panels fill the desktop height, and the mobile menu's log-out clears the player island. Artist and user pages are addressed by username, with old id links redirecting, and unknown usernames answer 404 in the API. The artist portal now sends the acceptances the artist actually ticked instead of always `true`.

### Patch Changes

- 6ffaab1: Activity, Notifications and Friends span the main panel like the other pages, so their title
  stays at the left edge while empty and error states centre in the panel instead of hugging the
  left side and the top. Liked Songs centres its empty state below the header, and the
  collection Back button sits above the cover instead of on its corner. Search shows an empty
  state when there are no categories to browse instead of a lone "Browse all" heading.
- 197d126: Below the desktop breakpoint, Liked Songs, playlists, albums and genre pages show Back in the
  mobile header like the other nested pages, and their hero no longer carries its own arrow.
  Friends tabs count friends and requests only once they have loaded, zero included, and the
  playlist finder shows larger covers on wider screens.
- cb697b9: Adding songs to your own playlist works again. The playlist page used to keep showing the
  browser's cached copy for up to 30 seconds after a track was added, so the new song did not
  appear, stayed on offer with its Add button and could be added twice; the page now
  revalidates the playlist on every refetch. The "find something for your playlist" search
  matches artists as well as titles, shows the artist's name instead of an id and no longer
  repeats the title in a second column.
- f52d145: The desktop top bar has Back and Forward buttons left of the search field, so playlists,
  albums, Liked Songs and genre pages no longer carry their own Back arrow on desktop. Below the
  desktop breakpoint the hero keeps its Back button, which now shows its round background.
- 7dbf820: Fixed the sign-in and registration forms rejecting an autofilled address with a stray space as "Invalid email address"; the address is now trimmed and lower-cased before it is checked and sent.

## 1.5.1

### Patch Changes

- d18744d: Moved every artist-only endpoint under `/artists/` (ADR-0070). The artist workspace is now `/artists/me/...`: `/releases/**` → `/artists/me/releases/**`, `/release-tasks` → `/artists/me/tasks`, `/distribution` → `/artists/me/distribution`, and `/artist-{dashboard,analytics,music,notifications,profile,search,workspace}` → `/artists/me/{dashboard,analytics,music,notifications,profile,search,workspace}`. Account deletion is `DELETE /artists/me` instead of `DELETE /artists/:id`. The listener's followed artists moved from `GET /artists/me/following` to `GET /users/me/following/artists`. Removed the unused `POST /tracks`, `PUT /tracks/:id`, `POST /albums`, `PUT /albums/:id`, `DELETE /albums/:id` and `PUT /artists/:id`. web-artists and web-player call the new paths.
- 01651ca: Switching tracks no longer floods the API with fragment requests. The API now exposes
  `Retry-After` to the browser; the player read the hidden header as `0` and retried a paced
  (429) fragment in a tight loop until the throttler blocked the listener. The player now waits
  a second when the header is missing and gives up after five 429s, handing the fragment to its
  regular backoff. nginx answers its own rate limit with 429 instead of 503 and gives CMAF
  fragment ranges their own budget, so a track switch no longer trips the generic API limit.

## 1.5.0

### Minor Changes

- 6ae3b35: Every play now opens a playback session (ADR-0067). `POST /tracks/:id/play-sessions` returns the manifest with a signed token and replaces `GET /tracks/:id/manifest`, which was removed. `GET /tracks/:id/cmaf/:bitrate` authorises by the `?t=` token instead of the access cookie; it serves a `Range` of at most one fragment (~10 s) exactly and answers any longer or missing range with one response released no faster than real time plus a 60-second allowance, so a track can no longer be downloaded at once. The budget is shared by all of a listener's sessions for a track, and a listener ahead of it gets `429` with `Retry-After`. Logout, password reset, sign-in revocation and staff session revocation or take-down revoke the user's playback sessions, and the token is redacted from API and nginx logs. The web player opens a session for each play, carries its token on every rendition request, reopens the session once on `403` and waits out a `429`.
- ad2f71f: Removed the podcast vertical from the web player (podcast pages, saved episodes, the Podcasts home tab and library items, and the related translations and legal wording), since Bitrate is music-only (ADR-0066).
- 3ea0830: Removed the hls.js fallback chain. Browsers without MSE, and plays whose CMAF loader fails, now
  hear the track's CMAF rendition file natively through `<bitrate-player>`'s `renditionUrl`; the
  player no longer receives a progressive file URL. A track without a manifest is reported as
  unplayable instead of falling back to HLS. Track and album responses no longer require
  `playbackVersion`, which the API drops with the legacy formats.

### Patch Changes

- Updated dependencies [bb90f3d]
- Updated dependencies [959cfa2]
  - @bitrate/player@2.0.0
  - @bitrate/ui-react@1.2.4

## 1.4.0

### Minor Changes

- c935ab5: The player now shows the playing track on the lock screen and in the OS media controls and answers the media keys (`media-session`), starts the next track just before the current one ends instead of after a gap, and lets listeners pick the stream quality or leave it on Auto, a pick that holds for the following tracks. In web-player the quality picker sits in the now-playing view, Shift+←/→ skips 10 seconds, L likes the track, Q opens the queue, + and − change the volume, and screen readers hear which track is now playing.
- 894e277: Translate the rest of the app into Ukrainian and Polish: Activity, Friends, Notifications, Charts, Stats, Profile, Album, Artist, Podcast, Playlist, Library, the player and the side panels now follow the chosen language, with proper plural forms. Dates, relative times and numbers are formatted in the app's language instead of a fixed English or the browser's locale.
- 33e5f72: The player bar, the mobile island, the now-playing view and the floating window now all mirror the one `<bitrate-player>` that plays, so play, shuffle, repeat and seeking come from the same element everywhere. The bar, island and now-playing view keep their design, and Previous/Next keep their track previews. The floating window is now the element's `floating` layout, moved into the picture-in-picture window. `@bitrate/player` gained translatable `labels`, a `stacked` seek, theme variables for accent, Play button, rail, thumb and time, and optional `duration`/`startTime` on a source that are shown, and the start resumed, before the media loads. A host-composed element also keeps its content width in a flex row.

### Patch Changes

- 7751fcc: Moved the CMAF/MSE playback path with adaptive bitrate from web-player into `@bitrate/player/engine`. The host now supplies the storage for remembered bandwidth and the debug default through `configureCmafEngine`; web-player plays exactly as before, now through the shared engine.
- 2da2be0: `<bitrate-player>` gained a streaming mode: with `streaming` set it plays `source` over the CMAF path with adaptive bitrate, falls back to the host's legacy adapter, prefetches `next` into a second media element and switches to it instantly, and reports `statechange`, `ended` (with the play key), `play`, `pause` and `error`. Hosts can now `seek()`, set `volume` and `muted`, read `state`, and point a second element at the first with `mirror` to render and control it. web-player now plays through this element instead of its own audio slots; playback behaves as before, and a play requested before the track had loaded no longer gets lost.
- f2ff45b: Artists can now publish an approved release on Bitrate from the Launch stage, right away or as a premiere at the planned time, take it offline and publish it again. A release goes live all at once: its tracks stay hidden from listeners until every recording has been converted, then the album and tracks appear together and followers get one notification. The workspace links to the album in the player once the release is live. Admins can retry a failed publication and take a live release down; a release taken down by Bitrate cannot be republished by the artist. Artists can also delete a release draft. Track and album responses now include `publishedAt`.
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
- 7c791a5: Fixed layout glitches found by the new screenshot tests. Cards in profile grids no longer overlap each other, the home artist row keeps its card width, listening stats tiles fit four to a row on wide screens, and artists without a picture get a soft colour wash in the hero and the About panel instead of a stretched placeholder.
- 4467897: Show the design's states and copy. Error pages and toasts no longer show raw exception or schema text; the library, Liked Songs, albums and profiles get their own "could not be loaded" states with Try again instead of falling back to "not found"; empty states for the library, podcasts, albums and playlists use the design's copy and actions; the artist page orders Fans also like before About; legal pages use the design's heading sizes; nested pages on mobile get a Back button.
- b398ca8: Reach every page from every screen size: the library panel, the profile menu and the mobile menu now share one navigation list, so Charts, Activity, Friends and Your listening are on phones too. The profile menu no longer previews notifications (the bell does), the dead Premium, Support and Download links are gone, and pages on mobile show their own title once.
- 61c6190: Give each action one behaviour. Playlists are always created through the library form; the library no longer repeats listening history (it lives on Recents, and Home links there); the library panel and page share one sort, now called "Recently added". Every like button shares the server's liked state, so a track liked beyond the first hundred shows as liked everywhere. Playlist and album cards always open on click and play from their Play button; Up Next plays context tracks from the row; the header Activity panel plays tracks like the Activity page; Sign up and Log in read the same on every header.
- 88b9232: Draw the same pattern the same way everywhere. Filter chips, tabs, menus, page search fields and error states each come from one shared component, header popovers show the same states as their pages, and every surface uses the design's colour roles, so menus and hover states no longer turn invisible in the light theme.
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

- f9bff71: Podcast episodes became searchable on the server: `GET /v1/podcasts/{id}` accepted an optional
  `q` that narrowed the episode page and its total to a case-insensitive title or description
  match, and the podcast page searched and paged through every episode with it instead of
  filtering only the first 50 in the browser, while saving an episode updated the library
  optimistically and reported failures.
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

- 327a8ba: Add the activity feed: what the people you follow played this week, with Play on every row, an Activity item in the library navigation and a "Show all" link in the header's friend activity panel.
- 3db5893: The sign-in, 2FA, sign-up, password recovery and email verification screens follow the new Pencil design: a full-screen brand panel beside the form (sign-in, 2FA, sign-up) or one centred card (recovery, verification), the Unbounded/Inter brand type, labelled fields with inline validation, a six-cell 2FA code field, and inline alerts for a failed sign-in, a sent reset link and a broken reset link instead of toasts. Social sign-in shows Google, Facebook and Apple up front and folds the other providers behind "More options". The auth screens no longer render the public header and footer.
- ee8aa01: New Trending & charts page (`/main/charts`, in the library navigation): Top songs, Top artists and Rising tabs with ranked rows — songs play when chosen, artists open their page — plus loading, empty and error states.
- 622b21c: Bitrate ships three languages: English, Ukrainian and Polish. Russian and German are removed from the web player's language picker and from the API's error and validation messages; a saved Russian or German preference, or a matching Accept-Language, falls back to English.
- 2df669f: Add the friends pages: friends with live presence (listening, online, away, last seen), find people and send friend requests, and received or sent requests to accept, decline or cancel. Friend request notifications get their own icons, links and filter.
- 7836a87: The web player no longer shows invented content or controls that do nothing. Search suggestions, browse categories, genre charts, popular artists, an artist's top tracks and "Featuring" playlists come from the API; "This Is" / "Radio" cards, the Download / Invite / Mix buttons, the video settings, volume normalization and the equalizer were removed. Playlist and album likes, Liked Songs counts and the Library Albums tab read the server, so they follow the account to a new browser. The header gained a friend-activity panel, notifications that open the follower or artist, an install button driven by the browser's own prompt, and Bitrate Connect: this browser registers as a device, saves its queue and position, and an empty player continues the saved queue after sign-in (playback is not handed off). Privacy toggles, language and streaming quality are saved to the account, and the Low/Normal qualities cap the stream at 128/192 kbps. Footers link only the published legal documents. The contracts package gained the new endpoints.
- 7836a87: The landing page is a full-screen sequence of eleven scenes with keyboard, wheel, dot and swipe navigation, a WebGL backdrop with 2D fallbacks and a static reduced-motion version. Guests are offered "Create account" and "Log in" and are never sent into the player; signed-in visitors get "Open web player". The landing styles moved to Tailwind and design tokens.
- 054ae93: Add the notifications page with type filters and mark-all-read, restyle notification rows to the design, and link the header popover to the full page.
- 74f3eae: Add the listening analytics page: stat tiles, top tracks and top artists for the last 4 weeks, 6 months or all time, linked from the profile menu as "Your listening".
- 0e9e5f8: Track lists show the album each track belongs to, linked to the album page, instead of "Unknown Album". The API gained `GET /albums/by-tracks?trackIds=…`, which answers the earliest live album of up to 100 tracks per call (null for singles). The player now uses the design system's type: Unbounded for headings and lyrics, Inter for text.

### Patch Changes

- ea62883: The desktop app follows the design system's shell: a 40px top bar with the Bitrate wordmark and a 420px search, one rounded workspace card holding the library, the page and Now Playing, and a floating 88px player card. The library panel gains Home, Search, Liked Songs and Recents navigation; Now Playing shows the artwork, title and the next three tracks; the player bar uses the primary 46px play button, a 3px seek rail and moves Bitrate Connect and the floating player beside the volume.
- 8b40e1f: Artist pages follow the design: a rounded hero with the verified badge, an 80px name and monthly listeners; a 56px play, shuffle, an outline Follow button and the more menu (play moves to the right on phones); Popular as ranked chart rows beside a 440px Discography with chip filters and design release cards; and Featuring, Fans also like and About in the design's sections. Loading, error, not-found and "no music yet" use the design system's states. Follow buttons everywhere are the outline button.
- 0b75009: Signed-out sessions no longer log "Query data cannot be undefined" for the current user: a 401 from `auth/me` is cached as signed out.
- 87c43d5: Show a person placeholder for users and a microphone placeholder for artists without a picture, instead of the 6.5 MB playlist cover.
- 8decb7e: A play that fails to reach the listening history is retried after 30 seconds, at most three times, and not at all when the API refuses it for good. Before, the player retried on every playback tick and flooded the API until it answered 429.
- 625d2b0: The play button on album, playlist and track cards starts playback at once instead of opening the page: home recommendations, search, genre pages and the expanded library all play in place, while the rest of the card still opens it.
- fe3423b: Playlist, album and Liked Songs pages share the design system's Collection Header: a 200px cover with 12px corners, the type, a 64px Unbounded title and the owner line with its facts; phones stack a 220px cover over the title. Albums say whether they are an album, single, EP or compilation.
- 4a9ef64: Error, empty and not-found screens use the design system's State/Message: a 72px icon circle (red for errors), an Unbounded title and primary/outline actions — including the app error boundaries, search and podcasts. Playlists explain an expired session (with Log in), a private playlist, a missing one and rate limits; playlists, albums and Liked Songs load with a cover and track-row skeleton. Albums get a Play button and a heart in their action bar, show the release year in the header and leave out Date added.
- b11c65b: Home follows the design: All / Music / Podcasts chips, a "Made for" eyebrow over a time-of-day greeting ("Good evening, Maya" in English, Ukrainian and Polish), 56px quick tiles, Unbounded section headers and the design system's album and artist cards — which every card carousel now uses.
- 7494aaa: The artists portal's public page no longer copies Spotify for Artists. The old page reproduced its structure, copy, product names (Campaign Kit, Marquee, Showcase, Discovery Mode, Canvas, Countdown Pages, Loud & Clear), blog images, and photos and videos of real artists; all of it is gone, together with its mega-menu header, footer and the non-functional language switcher. The new page says what the workspace does today — release workspace, tasks, distribution plan, analytics — with sign-up and log-in, on Bitrate's own artwork. In ui-react, `PlayIcon` and `SavedSongIcon` default to Bitrate purple instead of Spotify green, the Storybook stories use Bitrate album covers instead of four Spotify advertising posters, and unused payment-method icons were removed. web-player no longer serves those posters from `/images/banner-*.jpg`.
- b65a871: The player uses Inter, the design system's text face, instead of Poppins, and track rows follow the design system's sizes: 13px semibold numbers, 14px titles, 12px artist, date and duration. The playing track shows a still audio-lines icon instead of the animated equaliser bars.
- 6e99f48: Cards and track rows show their violet focus outline only for keyboard focus, so clicking a card's play button or a row's heart no longer leaves an outline around it.
- f0453a7: Library follows the design: a "Your library" eyebrow over the heading with a primary Create playlist button, tabs, a filter field and sort select, and saved playlists and albums as design cards in five columns whose play button starts them; phones keep the list/grid switch with 64px rows. Liked tracks use the track table (with artist names instead of ids) and play as Liked Songs; the create form, loading and empty states use the design system.
- bb769d2: Phones navigate and control playback from one floating island: the playing artwork in a gradient ring opens Now Playing, Home / Search / Library sit in round tabs and play is a white button; it replaces the bottom tab bar and the mini player. Now Playing follows the design: the playing context in the header, a large cover, the Seek Bar over a 68px Transport with shuffle and repeat, Bitrate Connect, lyrics and queue, and on wide screens Up Next, the artist and credits beside it.
- 66f7304: Update Next.js to 16.4.2.
- e4472e6: Transitive dependencies with published advisories were moved to patched releases through workspace overrides: tinypool 2.2 under Docusaurus (two critical advisories), deepmerge-ts 8 under the Prisma CLI, serialize-javascript 7, uuid 11, postcss-selector-parser 7 and katex 0.18. node-forge and braces, used only by Expo's build tooling, have no patched release yet and are listed in the audit's ignore list with that reason.
- bd07372: Playlist, album and Liked Songs pages follow the playlist design: a padded main panel, a rounded Collection Header whose wash fades into the card surface, a 56px Play button with 26px controls (a 40px Play at the far right on phones), and a track table with the design's columns — 42px number, title, Album 260, Date added 130 and duration — 68px rows with 46px covers and the playing row highlighted.
- 24d4395: Podcast shows follow the design: a 232px cover beside the Podcast eyebrow, a 54px title, the publisher, the episode count with language and explicit badges and the description; a share button that copies the link; Episodes and About tabs; Newest and Saved filters with an episode search; and Episode Rows with date, length, description and save. About lists publisher, language and content. Loading, errors and an empty show use the design system's states. Following, progress and episode playback stay for later.
- 48e14bf: Settings follow the design: every section is a tile in a two-column bento with an Unbounded heading, Setting Rows with a bold label, a 13px description and the control on the right, outline selects and violet switches, outline and primary buttons (destructive for turning 2FA off), a design search field and a warning banner when sessions cannot be loaded.
- db3285a: Profiles follow the design: a 180px round avatar beside a 72px name and the bio, with Edit profile and Settings on your own profile and an outline Follow button on someone else's. Your profile is a bento of tiles — top artists, top tracks (with the right columns), your playlists, following artists and the people you follow — and public profiles show their playlists as design cards with followers and following as avatars. Loading, signed-out and not-found use the design system's states.
- 2130dfd: The seek and volume sliders show their whole range: a new `progress-track` role draws the unplayed rail behind the primary fill in every theme.
- 75f7437: Queue, Recents and Lyrics follow the design: a page title with a ghost Clear action, Unbounded section headings and track-table rows (number or playing marker, 46px cover, title and artist, duration) for Now playing, Next in queue, Next from and each day of history; lyrics in the design's 34px Unbounded lines beside the track. Empty, nothing-playing, no-lyrics, loading and error use the design system's states.
- 7a54753: Search follows the design: a five-column grid of genre tiles, results with chip filters, the API's top result in its own panel beside ranked songs, playlists to jump into and list rows with the kind of each result. Songs play when chosen, from the top result, the songs column and the Songs tab. No results, partial results, loading and errors use the design system's states, and genre pages open with a Collection Header in the genre's colour.
- 1fd324c: System screens follow the design: the 404 is "Signal lost" — a track that does not exist, stuck at 4:04 over a flatline, with Play something else, Search and suggestions; the offline page, the app error boundary and the start-up failure show the logo with the design system's message; and route loading shows skeletons of the page instead of a spinner.
- b03cc41: The top bar follows the design: the Bitrate wordmark, search, notifications, friend activity and the avatar; the theme switcher and Install move into the profile menu. Covers, artwork and avatars that fail to load (or are missing) show the placeholder of their kind instead of a broken image. The Now Playing panel scrolls again.
- be77f55: Track rows centre their content and have even 8px side padding, with the duration aligned to the header clock. The volume slider gets a thumb, and in the player bar both the seek and volume thumbs appear only while the slider is hovered or focused.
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

## 1.1.2

### Patch Changes

- 8da2953: Fixed production deploys failing at `task prod:deploy` with `CLOUDFLARE_TUNNEL_TOKEN is missing
a value`. The `cloudflared` service in `infra/docker-compose.prod.yaml` has no profile gate, so
  it is always part of the stack, but `deploy_reusable.yml`'s preflight and `.env`-rendering steps
  never knew the name — even with the secret already set on the `production` environment, it was
  never read or written into the rendered `.env`. Added `CLOUDFLARE_TUNNEL_TOKEN` to the required
  variable list, both steps' `env:` mappings, and the render body.

## 1.1.1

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

## 1.1.0

### Minor Changes

- 0ff841a: Added Sentry error monitoring, tracing, and session replay to the web player across all three Next.js runtimes — browser, Node server, and edge — matching the API's existing environment and release conventions. Client events are tunnelled through the app's own origin so ad-blockers cannot drop them, and the route guard now lets that tunnel through. Source maps upload on a production build when `SENTRY_AUTH_TOKEN` is present.

### Patch Changes

- 0ff841a: The service worker no longer sweeps caches left by the pre-rebrand prefix. The product has no installed clients to clean up after, so the sweep only kept a dead brand name in the source; its unit spec now asserts the opposite guarantee — that caches outside the worker's own prefix are never touched.
- 0ff841a: Dropped the non-standard `local` value for `NODE_ENV`. Node tooling recognises only `development`, `production`, and `test` — Next.js warns on anything else and assigns one of the three itself, and Nest never sets the variable at all, so `local` only ever appeared as a schema default that no runtime produced. Both env schemas now accept the three standard values and default to `development`; the Sentry environment fallbacks follow.
- 0ff841a: Upgraded both Next.js apps to 16.3.4. The release removed `experimental.turbopackMemoryLimit`, which the web player used to cap Turbopack's dev cache; it has no replacement, so disabling the Turbopack filesystem cache is now the only lever there.
- 0ff841a: The web player's Sentry DSN now comes only from `NEXT_PUBLIC_SENTRY_DSN`, with no hardcoded fallback — an unconfigured build starts the SDK disabled and reports nowhere instead of adopting a baked-in project. The variable is passed as a Docker build arg through the image workflows, since `next build` inlines it into the client bundle and a runtime-only value would never reach the browser.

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

- adc2b7c: The design tokens now carry the Bitrate palette instead of Spotify's. `--color-primary` is
  Bitrate Purple `#7c3aed` rather than Spotify green, and its foreground flipped from black to
  white — black on that purple measures 3.69:1 and fails WCAG AA, white measures 5.70:1 and
  clears it. The `green` scale was
  retuned from Spotify's `#1db954` to `#10b981` and now serves only `success` and a chart series;
  `blue`, `red` and `neutral` were retuned to the brand scales; `orange` was replaced by `amber`,
  which is what `warning` and `chart-4` now reference. `--color-spotify-green` and
  `--color-spotify-green-hover` are gone, and the `.bg-auth-spotify` utility is `.bg-auth-brand`.

  A third theme, **dim**, joins dark and light. It is deliberately partial: `:root.dim` overrides
  only the surface, text, border and action roles, so every other role — component-scoped roles
  included — inherits its dark value. Adding a theme to
  `apps/web-player/src/shared/constants/themes.ts` now propagates to the switcher, the provider,
  and the no-flash boot script on its own, rather than needing three hardcoded lists updated.

  Client storage keys moved from the `spotify*` prefixes to `bitrate*`, and the service-worker
  cache is `bitrate-web-player-v1`, so saved playlists, recent searches, player position, the
  restored session, and settings do not carry over and the old cache is evicted once.

  The logo is unchanged on purpose while a Bitrate mark is being designed.

- adc2b7c: Every workspace package moved from the `@spotify/` namespace to `@bitrate/`, the first step of
  the rebranding described in `apps/docs/docs/brand/`. Imports, `--filter` targets in `Taskfile.yml`,
  `lefthook.yml`, and the CI workflows, and the agent-layer rules under `.claude/` were updated to
  match. Documentation that narrates the removed `@spotify/tokens` and `@spotify/tokens-generator`
  packages kept the original names, because those packages never existed under the new namespace.
- aa0e46b: Loading any page dropped most of its JavaScript and fonts. Next.js requests dozens of
  content-hashed chunks at once, which tripped nginx's page rate limit — and nginx answers a
  limited request with a 503 and an HTML body, so the browser reported `Refused to execute script
… MIME type ('text/html')` instead of anything about throttling. Build output now has its own
  location, outside the limit, and is served with a one-year immutable cache.

### Minor Changes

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

- 29a1bea: Added the artist page with follow, popular tracks and discography, a real playback
  queue with a dedicated screen, three-state repeat, a lyrics screen, and artists in
  search results behind working filter tabs. Settings now persist across reloads, and
  the compact-library and now-playing-panel switches actually change the interface.
  Replaced the hardcoded credits block with the playing track's real artist, connected
  the previously dead "Popular artists" section and home tabs, added global playback
  shortcuts, error/not-found boundaries, and a PWA manifest with robots and sitemap.
- f72b2f0: Listening history is now recorded. A track played for more than fifteen seconds
  is written to the history, which had never happened — the mutation existed but
  nothing called it, leaving the history table empty for every user and "Top
  artists this month", "Top tracks this month" and Recents permanently blank.

  The library sidebar filter chips now actually filter. They previously kept their
  selection in local state that nothing consumed, and an active chip painted white
  text on a white background. Followed artists and saved episodes join playlists
  in the list, each linking to its own screen. The "Albums" chip was removed
  because no per-user saved-album endpoint exists behind it.

  The profile gained a "Following artists" section, so artists you follow are
  visible somewhere, and its sections are evenly spaced instead of colliding.

  The avatar picker accepts a dropped image and no longer shows the browser's
  own locale-specific "no file chosen" label, which contradicted the language
  selected in the app.

- f72b2f0: The light theme reads as a designed counterpart to the dark one rather than an
  inversion of it. The dark theme builds depth by floating lighter panels on a
  near-black page; the light theme had flipped that relationship, making the page
  pure white and the panels grey, so nothing could sit above anything and every
  screen collapsed into one flat sheet. The page now recedes to a soft neutral,
  panels come forward in white, hairlines carry the edges where white meets white,
  and body copy uses a deep ink instead of full-strength black.

  The home hero's ambient wash became a theme token, so it stays moody in the dark
  and turns into a pale tint in the light instead of a saturated purple slab. The
  gradients over the profile and playlist action bar, the carousel arrows, the
  active library filter chip and the empty Liked Songs message no longer assume a
  dark background.

  Light-theme type was also toned down. Dark text on a light ground is rendered
  with subpixel antialiasing that thickens every stroke, so the weights tuned for
  the dark theme read as heavy-handed here: grayscale smoothing and a one-notch
  step down across the bold range restore the intended feel without touching the
  dark theme. Body copy sits on a soft graphite rather than near-black, and the
  profile avatar's surround follows the theme instead of staying a dark disc.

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

- f72b2f0: Playback now opens at the quality the connection actually supports. Every track
  previously started on the lowest rung and climbed, because each track built a
  brand-new bandwidth estimate from zero — so even on fast connections the first
  ~20 seconds played at 128k. The measured estimate is now remembered across
  tracks and reloads and picks the opening rendition, while a genuinely cold start
  with nothing measured still opens low. A remembered estimate older than six
  hours is discarded rather than trusted.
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

### Patch Changes

- f72b2f0: The artist page's "About" card now lays the listener count and biography over
  the portrait instead of splitting them into an image and a separate grey strip,
  matching how the block is presented in the real product. The biography is
  clamped to three lines with a show more/less toggle, and the card grows with an
  expanded biography rather than clipping it.
- 73bda26: The artists portal has real page metadata, and both apps hand iOS an icon it can actually use.

  Its browser tab read `@bitrate/artists` and its description was still `Generated by create next
app` — the string Next's template ships, which is what a search result or a shared link would have
  shown. Both now come from a `SITE_NAME`/`SITE_DESCRIPTION` pair mirroring the web player's, and the
  title gains the same `%s · Bitrate for Artists` template so nested pages read correctly.

  Both apps declared `apple-touch-icon` as the SVG. iOS ignores an SVG there and screenshots the page
  instead, so adding either to a Home Screen produced a thumbnail of the page rather than the mark;
  they point at `apple-icon.png` now.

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

- a2c7d43: The documentation site and Storybook get their own hosts: `docs.bitrate.me` and `ui.bitrate.me`.

  Both are prebuilt static bundles served by nginx inside their own container, sharing
  `infra/nginx/static-site.conf`. They listen on 8080 rather than 80 because they run as the
  unprivileged `nginx` user, which cannot bind a port below 1024 — the previous docs image asked for
  port 80 under `USER nginx` and could never have started. Its server config was also assembled by
  an `echo` with line continuations inside single quotes, which writes the backslashes into the file
  for nginx to reject; it is a real file now.

  `packages/ui-react` gained a `build-storybook` script and an image. The library build has to run
  first: the svgr plugin generates `src/icons/svgr/` during it and the stories import from there.

  The edge nginx routes both through one shared snippet that takes its backend from a
  `$static_upstream` variable set in each server block — a variable rather than a literal, so a
  recreated container with a new address does not serve 502 until nginx restarts.

  The service worker's cache version is bumped to v3. `/icon.svg` kept its path through the logo
  replacement, so every client that had already installed v2 went on serving the old mark from its
  precache — the network copy is only consulted after a version change clears it.

- 10095e5: An unsupplied Docker build argument no longer produces a confusing "Invalid URL"
  failure. A Dockerfile's `ENV X=${X}` sets the variable to an empty string when
  its `ARG` was not passed, so `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL` and
  `API_URL` arrived present-but-empty and failed the URL format check instead of
  the "required in production" check that names them. Empty is now treated as
  absent, which also fixes the case where the build succeeded without enforcement:
  `API_URL` of `''` is not nullish, so the `/api-media` rewrite resolved to a
  relative destination rather than falling back to `http://localhost:3000`.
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

- 208996d: The web-artists container reported unhealthy while serving correctly. Its root path answers 307
  to `/auth/login` because the portal is behind auth, and the health check demanded exactly 200.
  It now accepts any status below 500 — the check is meant to prove the server is up and routing,
  not that a given page is public.

  All three checks also lacked an error handler on the request, so a refused connection surfaced as
  an unhandled `error` event and a stack trace instead of a clean failure.

- c4762b7: Pinned the vulnerable transitive dependencies flagged by Dependabot to their
  patched releases through pnpm overrides, and moved Next.js to 16.2.11. The
  affected packages reached the apps at runtime — multer, socket.io-parser, qs
  and body-parser in the API, dompurify and mermaid in the docs site, next in
  both web frontends — so this closes the advisories in shipped code rather
  than in tooling alone.
- f72b2f0: The next/previous track hover cards space the cover art away from the label
  instead of butting them together. Dragging a sidebar edge now tracks the pointer
  directly: the 300ms grid transition that makes the collapse/expand buttons
  smooth was also animating every drag frame, so the sidebar trailed the cursor.
  The main footer's Facebook link uses the glyph icon matching the Twitter and
  Instagram marks instead of a filled blue disc.
- 82cf091: The FSD layer guard now enforces the rule it claimed to. Its restricted-import
  list held exact specifiers such as `@/entities`, but `tsconfig` maps `@*` to
  `./src/*`, so `@entities/Player` and any deeper path resolved while matching
  nothing — the lint rule reported violations only for an import form the codebase
  never uses. It now matches both alias forms at any depth.

  With the guard working, seventeen genuine violations surfaced and are fixed: the
  Media Source Extensions playback subsystem lived in `shared/` while importing
  from `entities/Player`, and two files in `shared/hooks/` were re-export shims for
  `entities/Track`. The subsystem moved into the Player entity that owns it, the
  shims are gone, and its one remaining cross-entity dependency — a domain type it
  used for two fields — is now a narrow type the Player entity declares itself.

  Navigation, styling and settings fixes ride along: the mobile bottom bar is built
  from links rather than buttons, so middle-click and open-in-new-tab work again;
  the settings dropdown no longer becomes keyboard-unreachable when it is given an
  empty option list; overlays share one z-index scale instead of eleven ad-hoc
  values with `!important` escapes; and raw palette colours were replaced with
  design tokens.

- 8ef2285: A stalled audio fragment request no longer ends playback in silence. The
  per-attempt timeout aborted its own `AbortController`, and the retry backoff
  then waited on that same already-aborted signal — so it resolved immediately and
  the request returned "superseded" on the first attempt. The buffer filler reads
  that as a benign cancellation, so it stopped without reporting an error, the
  250 ms refill tick restarted it forever, and neither the error toast nor the
  CMAF-to-HLS fallback ever fired. The configured retry budget was dead for every
  timeout. Backoff now waits on a plain delay and checks currency afterwards, and
  an exhausted request throws so the caller can surface it.

  Recovering from a full media buffer also works in the first 30 seconds of a
  track: the quota handler previously only trimmed behind the playhead, which
  frees nothing that early, so the track dropped out of Media Source Extensions
  entirely. It now falls back to evicting buffered media ahead of the playhead,
  keeping a safety margin around the current position.

  Skipping backwards from the first track no longer wraps to the end of the queue
  when repeat is off, matching how skipping forward from the last track behaves.

- a5ceca4: Split the largest source files into focused modules without changing any
  behaviour. On the server the tracks service became separate query, upload, and
  streaming services, the audio pipeline separated encoding from upload and
  publication, the WebSocket gateway handed its connection and playback state to
  a registry, social sign-in moved to its own controllers on both sides, and the
  database seeder became one seeder per step. In the player the stream loader
  separated bitrate choice and the download loop from the MediaSource lifecycle.
  In the artist app the registration form, the header submenu, and the slide
  video hook each split along their own seams.
- 4c0b453: Aligned the web player with the regenerated OpenAPI contract: track responses now validate the `playbackVersion`, `fragmentTimescale`, and `durationTicks` fields the API already returns, and the user search request no longer sends invalid path parameters for an endpoint that only accepts query parameters.
- 060d8ba: The route screenshot baselines carry the Bitrate mark, and the gate that guards them can now see a
  change that size.

  `maxDiffPixelRatio: 0.02` allowed 18,000 differing pixels on a 1280×720 shot — eighteen times the
  area of the header logo. Replacing the logo outright therefore passed the screenshot suite without
  a single failure, and `--update-snapshots` declined to rewrite the baselines because it saw no
  difference worth recording. Both still showed the previous product's logo.

  Consecutive runs are byte-identical here, verified down to a ratio of zero, so the threshold is now
  0.0004 — roughly 370 pixels of headroom for antialiasing, comfortably under anything logo-sized. An
  8-pixel change to the logo's height fails both specs under the new value and passes under the old
  one.

- f72b2f0: Search results appear again. The client schema required the singular type name
  ("playlist") while the API labels each result with the plural form it was
  queried by ("playlists"), and required all four result buckets even though the
  API returns only the ones asked for. Either mismatch rejected the whole
  response, so a search that found something rendered as "No results found" while
  a search that genuinely found nothing looked fine.

  The profile grids use auto-fill like every other grid in the app instead of
  auto-fit, which had stretched a couple of followed artists across half the page.

- f72b2f0: Settings no longer stretch the page past the viewport. The avatar picker's
  visually hidden file input is absolutely positioned, and with no positioned
  ancestor it was laid out against the page root, escaping the app shell's
  overflow clipping and leaving several thousand pixels of unpainted space below
  the interface.

  The Playback section drops the "Download the free app" promo, which advertised a
  desktop app that does not exist and whose button had no behaviour.

  Liked Songs uses a vector cover instead of a 48x48 JPEG that was being upscaled
  roughly sixfold wherever it appeared.

- 3c3ad99: Corrected the deployment URLs baked into the published container images. CI built both
  frontends against `http://localhost:3000` and a stale pre-rebrand Vercel host (web-player)
  or no API URL at all (web-artists), and because `next build` inlines every `NEXT_PUBLIC_*`
  value into the client bundle, no published image could ever reach the production API. The
  build now defaults to the real origins and keeps the Actions variables as an override.
- 10095e5: Bumped Vite from 8.0.16 to 8.2.2 in every workspace on that major.

  The bump was prompted by `build.emptyOutDir` appearing not to clear `packages/ui-react/dist`,
  but that turned out to be correct behaviour rather than a bug, and 8.2.2 behaves the same:
  Vite empties the directories rollup actually writes (`dist/esm`, `dist/cjs`) and not the
  nominal `build.outDir`. `dist/types` comes from `vite-plugin-dts`, which is not a rollup
  output, so nothing built in ever clears it — that is what `scripts/clean-dist.mjs` is for,
  and both it and `vite.config.ts` now say so.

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

## 0.1.0

### Minor Changes

- eedc147: Add adaptive HLS audio variants, resilient hls.js playback, and an atomic BullMQ conversion pipeline with versioned jobs, retries, FFmpeg timeouts, stale-job protection, cleanup, and processing statuses.

### Patch Changes

- 7aaa0f4: Fix authorization and private playlist exposure, make cache fallbacks safe, repair auth request retries and media URLs, and restore Base UI wrapper compatibility.
- Updated dependencies [7aaa0f4]
  - @bitrate/ui-react@0.0.2
