---
'@bitrate/ui-react': patch
'@bitrate/player': patch
---

Fixed the package builds on Windows: their own modules were treated as external because Windows paths do not start with `/`, so `dist` re-exported `.ts` source files that do not exist there.
