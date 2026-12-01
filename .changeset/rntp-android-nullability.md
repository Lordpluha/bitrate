---
'@bitrate/mobile': patch
---

Patched `react-native-track-player` 4.1.2 so its Android module compiles against React Native 0.88, where `Arguments.fromBundle` takes a non-null `Bundle`: a track without its original item now resolves to `null`, as the JavaScript side already expects.
