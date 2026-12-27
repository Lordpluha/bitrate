# Support chat microfrontend: behavior and implementation

## Goal and boundaries

One support chat, connected at runtime wherever a mini-chat is needed: `web-player` and
`web-artists` today. Decision record: [ADR-0091](../architecture/0091-support-chat-microfrontend.md).
Admin, desktop and mobile are out of scope, as are the chat's API and turning the chat on.

## Observable behavior and contracts

- Contract: `SupportChatContract` in `@bitrate/support-core/client`.
- Saved conversations keep their storage keys, so an open conversation survives the switch.
- The conversation belongs to one account: changing the account clears it.
- The artist dashboard's Support button opens the chat; without the chat it shows its notice.
- If the chat cannot be loaded, the page shows nothing in its place and keeps working.

## Acceptance and evidence

| ID | Observable criterion | Verification |
|---|---|---|
| AC-1 | A question asked in a page of another origin gets a streamed answer | `apps/support-chat/tests/e2e` |
| AC-2 | The page can open the chat, and the chat reports closing | the same, and `SupportChat.unit-spec.tsx` |
| AC-3 | The chat's styles do not change the page | the same, and `scope-styles.unit-spec.ts` |
| AC-4 | A page works when the chat cannot be loaded | the same, and `DashboardSupport.unit-spec.tsx` |
| AC-5 | One account never sees another's conversation | `SupportChat.unit-spec.tsx` |
| AC-6 | A deployed build with the chat on requires an HTTPS address | `env.unit-spec.ts` |

## Decisions and approval

The owner chose MFECP from GitHub Packages, plain React with Vite, `support.bitrate.me`, and every
place that uses the chat.
