---
'@bitrate/support-service': minor
---

The support assistant was given its own service: web chat, Telegram, the knowledge index and the operator inbox with a separate PostgreSQL database, no Redis, and RabbitMQ for Telegram messages and account deletions. Production kept using the copy inside the API until the switch.
