# @bitrate/support-core

## 0.5.0

### Minor Changes

- 7e99d76: The support assistant answered only from help articles and the published legal texts again. Fourteen new help articles in English, Ukrainian and Polish covered signing up and logging in, passwords and two-factor authentication, the interface language, the player and queue, playlists, pricing, history and recommendations, friends, reporting content, and for artists the profile, uploading, review, publishing and changing a live release. The developer pages of docs.bitrate.me, indexed since the previous change, were dropped from the index and from the API image, because the assistant cited internal and outdated pages over the help articles. `pnpm --filter @bitrate/api support:eval` checked retrieval against a question set in all three languages, and `@bitrate/support-core` exported `searchKnowledge` for it.

### Patch Changes

- ee2cb4f: The support assistant answered messenger contacts, such as Telegram users, from both listener and artist help articles, because a contact's role is unknown. Search results named each article's audience, and when listener and artist instructions differed, the assistant answered in two short parts, one for each.

## 0.4.0

### Minor Changes

- 00a7fbf: The support chat became its own app that the web player and the artists portal load at runtime, so a chat change no longer needs both apps released. The Support button in the artist dashboard opened the chat when it was available. The `SupportChat` component accepted a controlled `open` state, and its button and panel stayed above headers, the player, navigation and menus, and `PopoverClose` joined the popover parts.
- 9f6138e: The support assistant now uses Anthropic prompt caching. The system prompt with the tools, and the conversation up to the latest user message, are cached for five minutes. The answer step of a turn and the next message of the chat read them back at a tenth of the input price. Token usage reports cache reads and writes, and the API's monthly budget prices them at their own rates.

## 0.3.0

### Minor Changes

- d03f3ed: The landing's demo assistant with canned answers is gone, and the landing now shows the real support chat. On phones its button sits above the scene bar and hides on scenes where it would cover a block, as the demo's did. The app-wide chat button stays off `/`, and scrolling inside the chat no longer changes the landing's scene.
  
  The support chat now says "The chat is temporarily unavailable. Try again later." when the support service does not answer: on a 5xx, or when no response arrives while the browser is online. Before, a server error showed "Something went wrong" and an unreachable API showed "You are offline". `failSupportTurn` takes the browser's online state, `SupportChatStatus` and `SupportChatLabels.status` gain `unavailable`, and `SupportChat` takes a `triggerClassName` for its button and marks its panel with `data-support-chat`.

### Patch Changes

- 817e4fb: The support assistant now lists each source document once under its answer. Before, it cited every chunk it found, so a reply on the web or in Telegram could list "Terms of Use" three times.

## 0.2.0

### Minor Changes

- 365b735: Added the support assistant core (#569). `SupportAgent` turns a user message into streamed events: it searches the help knowledge base, answers with citations, or hands the conversation to an operator. The package also contains the conversation state machine, a help-article parser and chunker, renderers for web, Telegram, WhatsApp and Instagram, and a Vercel AI SDK adapter that resolves `provider:model` ids for Anthropic and OpenAI.
- 1e8e5f3: Added `@bitrate/support-core/client`: a browser client of the support chat API that starts and loads conversations and reads the streamed reply (Server-Sent Events from a `fetch` body) into typed events. Malformed frames are skipped, and `watchOperatorReplies` reloads the conversation while an operator holds it. The web apps share it.
- 8ccab1b: `createSupportModels().chatModel(id, { effort })` and `aiSdkChatModel` take an optional reasoning effort, passed to Anthropic models as `providerOptions.anthropic.effort`. Support answers can run at `low` effort, and thinking tokens, which are billed as output, stay within the budget.
- 9535870: Added the support assistant in Telegram. The webhook (`/api/v1/support/telegram/webhook`, off until `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` are set) checks Telegram's secret token, queues each private text message once by its update id and answers at once; the API process runs the same turn as the web chat and sends the answer as Telegram HTML with its sources, split within Telegram's limit. Each chat is one anonymous listener conversation in the user's language, limited to 20 messages a minute with a one-time notice, and `/start` gets a greeting. Operator replies from the support inbox reach Telegram users through the same queue. The support core gains the welcome and rate-limit notices in English, Ukrainian and Polish.

### Patch Changes

- 67d6583: Declared `main`, `types` and `typesVersions`, so TypeScript consumers that compile to CommonJS with `node10` module resolution, such as `apps/api`, resolve the types of both entries.
