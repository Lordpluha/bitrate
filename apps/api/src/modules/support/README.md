# Support assistant

The support assistant answers users in the web chat and in Telegram from the help articles
and published legal texts, and hands the rest to an operator in the admin support inbox.

| Folder | Role |
|---|---|
| `chat/` | Conversations, turns, budget, web chat API |
| `knowledge/` | Ingest of help and legal sources into Qdrant; `evaluation/` holds the question set run by `pnpm --filter @bitrate/api support:eval` |
| `telegram/` | Telegram webhook, worker and sender |
| `inbox/` | Operator inbox used by the admin |
| `retention/` | Deletes conversations idle for 90 days |

Goals, plan and how to bring it online:
[`apps/docs/docs/specs/support-knowledge.md`](../../../../docs/docs/specs/support-knowledge.md).
Architecture: ADR-0074 and ADR-0075 in `apps/docs/docs/architecture/`.
