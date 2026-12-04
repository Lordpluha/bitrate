---
'@bitrate/desktop': patch
---

The desktop app asked the API for a track's encrypted audio without saying so, and got a 404 or the
wrong bytes; it now requested the encrypted rendition explicitly (ADR-0077).
