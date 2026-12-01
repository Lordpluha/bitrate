---
'@bitrate/api': patch
'@bitrate/docs': patch
---

Pinned two transitive dependencies to their patched releases: `engine.io` 6.6.13 (GHSA-v775-f652-7rv6, a denial of service through an unhandled upgrade error), pulled in through NestJS's socket.io platform, and `cross-spawn` 7.1.2 (GHSA-ghv9-86vm-4v8m, command injection on Windows), pulled in through Docusaurus.
