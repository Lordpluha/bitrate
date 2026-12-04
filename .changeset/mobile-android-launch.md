---
'@bitrate/mobile': patch
---

The Android app no longer closes right after it starts: the native audio player module could not
load under React Native's New Architecture. Requests to the API work on a phone, where every
response used to be rejected, and release builds talk to the production API instead of localhost.
