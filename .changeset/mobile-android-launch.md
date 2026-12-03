---
'@bitrate/mobile': patch
---

The Android app no longer closes right after it starts: the native audio player module could not
load under React Native's New Architecture. Release builds also talk to the production API
instead of localhost.
