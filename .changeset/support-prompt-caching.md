---
'@bitrate/support-core': minor
'@bitrate/api': patch
---

The support assistant now uses Anthropic prompt caching. The system prompt with the tools, and the conversation up to the latest user message, are cached for five minutes. The answer step of a turn and the next message of the chat read them back at a tenth of the input price. Token usage reports cache reads and writes, and the API's monthly budget prices them at their own rates.
