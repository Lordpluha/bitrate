---
'@bitrate/web-player': patch
'@bitrate/web-artists': patch
---

Production builds can now turn on the support assistant chat. The repository variable `SUPPORT_CHAT_ENABLED` (default `false`) is passed to the web-player build as `NEXT_PUBLIC_SUPPORT_CHAT_ENABLED` and to the web-artists build as `VITE_SUPPORT_CHAT_ENABLED`. Before, neither the build workflows nor the Dockerfiles passed the flag, so the chat could not appear on bitrate.me or artists.bitrate.me.
