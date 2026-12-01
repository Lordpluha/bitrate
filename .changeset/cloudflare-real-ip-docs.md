---
'@bitrate/docs': patch
---

The deployment guide now covers proxying public hosts through Cloudflare, which production nginx supports by restoring client addresses from `CF-Connecting-IP` for Cloudflare's own ranges only, and the production k3s cutover runbook gained the checks the live cutover needed.
