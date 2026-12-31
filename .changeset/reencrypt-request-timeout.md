---
'@bitrate/api': patch
---

"Encrypt old tracks" could fail with a timeout although the tracks were queued: the request
downloaded every master before it answered. It queued the tracks without reading their masters, at
the bitrates they were already served in, and tracks whose conversion had failed went last.
