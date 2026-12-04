---
'@bitrate/desktop': patch
---

Fixed installed desktop apps showing "Bitrate could not be reached" at sign-in: release builds now talk to the production API instead of `localhost:3000`, and setting `BITRATE_API_URL` when launching the app points it at another API without rebuilding.
