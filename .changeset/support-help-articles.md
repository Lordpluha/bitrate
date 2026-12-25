---
'@bitrate/api': minor
'@bitrate/support-core': minor
---

The support assistant answered only from help articles and the published legal texts again. Fourteen new help articles in English, Ukrainian and Polish covered signing up and logging in, passwords and two-factor authentication, the interface language, the player and queue, playlists, pricing, history and recommendations, friends, reporting content, and for artists the profile, uploading, review, publishing and changing a live release. The developer pages of docs.bitrate.me, indexed since the previous change, were dropped from the index and from the API image, because the assistant cited internal and outdated pages over the help articles. `pnpm --filter @bitrate/api support:eval` checked retrieval against a question set in all three languages, and `@bitrate/support-core` exported `searchKnowledge` for it.
