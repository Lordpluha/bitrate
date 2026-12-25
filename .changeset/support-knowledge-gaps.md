---
'@bitrate/api': minor
---

Every support assistant reply stored its outcome: answered from sources, answered without sources, or handed to an operator. The operator API listed the questions the assistant could not answer from the help articles at `GET /v1/admin/support/knowledge-gaps`, newest first, filterable by channel, audience and locale, with the user's question and the assistant's reply.
