---
"@bitrate/api": patch
---

AI promotion no longer needs a Mistral key. Every `PROMOTION_MODEL_*_FALLBACK` now defaults to empty, so with `PROMOTION_AI_ENABLED=true` and only `ANTHROPIC_API_KEY` set the API starts, and each task runs on Claude without a fallback. Before, the Mistral fallbacks were on by default, and the API failed at startup without `MISTRAL_API_KEY`. Mistral can still be turned on by naming a `mistral:` model in `PROMOTION_MODEL_*_FALLBACK` and setting `MISTRAL_API_KEY`.
