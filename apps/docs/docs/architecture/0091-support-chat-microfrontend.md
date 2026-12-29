# ADR-0091: Support chat as a microfrontend

Status: Accepted

Date: 2026-12-27

## Context

The support chat (ADR-0074) was built twice: `web-player` and `web-artists` each held the same
session storage, chat state, translations and widget. A fix had to be made in both, and reached
users only after both apps were built and released.

## Decision

- **`apps/support-chat` owns the chat.** A plain Vite and React app with the conversation state, the
  saved session, the English, Ukrainian and Polish texts and the styles. It is built to static files
  and served by its own nginx image at `support.bitrate.me`.
- **Hosts load it at runtime through MFECP** (`@lordpluha/mfecp-vite` in the chat,
  `@lordpluha/mfecp-react` in the hosts). A host reads `/mfecp/manifest.json`, then mounts the
  component. The chat runs its own React, so hosts may use another version or framework.
- **The contract is `SupportChatContract`** in `@bitrate/support-core/client`: audience, locale,
  account, API address, an optional `fetch`, an optional controlled `open`, and one event,
  `openChange`. Hosts keep only what is theirs: where the chat is shown and who is signed in.
- **Requests still come from the host page.** Cookies, CORS and the API do not change.
- **The chat's CSS cannot reach the host.** The build limits its utilities to the chat's own elements,
  drops global rules and puts its theme tokens in a layer below the host's.
- **A host must work without the chat.** If it cannot be loaded, the page shows no chat, and the
  artist dashboard's Support button falls back to its notice.
- `SUPPORT_CHAT_ENABLED` still decides at build time whether a host shows the chat.
  `SUPPORT_CHAT_URL` says where from, and a deployed build with the chat on requires it.

## Consequences

- A change to the chat ships once, without rebuilding the hosts. A contract change must stay
  compatible with hosts already deployed.
- The chat downloads its own React on pages that show it.
- MFECP is published in GitHub Packages, which wants a token even for public packages: every full
  install needs one with
  `read:packages`: contributors set one up once, CI uses the job token, image builds take a secret.
  *Update, 2026-12-28: MFECP is installed from npmjs.com since 0.5.0, and none of this is needed.*
- The product gains an image, a DNS name and a certificate name to run.

## Alternatives considered

- **A shared workspace package**: least work and no runtime dependency, but every chat change still
  needs both hosts released.
- **Webpack or Vite Module Federation**: shares one React, but ties hosts to compatible bundlers and
  React versions; Next.js support is the weak point.
- **Import maps or single-spa**: suited to whole pages owned by separate apps, not to one widget.
- **An iframe**: the strongest isolation, but the panel's size, focus, theme and sign-in would all
  need messaging.
