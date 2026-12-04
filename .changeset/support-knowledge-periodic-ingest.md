---
'@bitrate/api': patch
---

The support assistant's knowledge index is now also checked every 15 minutes, not only when the API starts, so an index lost with a recreated Qdrant pod is rebuilt within minutes instead of at the next deploy. An unchanged index costs one alias lookup per check.
