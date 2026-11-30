# @bitrate/support-core

## 0.2.0

### Minor Changes

- 365b735: Added the support assistant core (#569). `SupportAgent` turns a user message into streamed events: it searches the help knowledge base, answers with citations, or hands the conversation to an operator. The package also contains the conversation state machine, a help-article parser and chunker, renderers for web, Telegram, WhatsApp and Instagram, and a Vercel AI SDK adapter that resolves `provider:model` ids for Anthropic and OpenAI.
- 1e8e5f3: Added `@bitrate/support-core/client`: a browser client of the support chat API that starts and loads conversations and reads the streamed reply (Server-Sent Events from a `fetch` body) into typed events. Malformed frames are skipped, and `watchOperatorReplies` reloads the conversation while an operator holds it. The web apps share it.
- 8ccab1b: `createSupportModels().chatModel(id, { effort })` and `aiSdkChatModel` take an optional reasoning effort, passed to Anthropic models as `providerOptions.anthropic.effort`. Support answers can run at `low` effort, and thinking tokens, which are billed as output, stay within the budget.
- 9535870: Added the support assistant in Telegram. The webhook (`/api/v1/support/telegram/webhook`, off until `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` are set) checks Telegram's secret token, queues each private text message once by its update id and answers at once; the API process runs the same turn as the web chat and sends the answer as Telegram HTML with its sources, split within Telegram's limit. Each chat is one anonymous listener conversation in the user's language, limited to 20 messages a minute with a one-time notice, and `/start` gets a greeting. Operator replies from the support inbox reach Telegram users through the same queue. The support core gains the welcome and rate-limit notices in English, Ukrainian and Polish.

### Patch Changes

- 67d6583: Declared `main`, `types` and `typesVersions`, so TypeScript consumers that compile to CommonJS with `node10` module resolution, such as `apps/api`, resolve the types of both entries.
