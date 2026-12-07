---
'@bitrate/api': minor
'@bitrate/mobile': minor
'@bitrate/desktop': minor
---

Added Google and Facebook sign-in to the desktop app and the Android app. The sign-in runs in the system browser and comes back on `bitrate://auth/callback` with a one-time code: the API ends a start made with `client=native` and an S256 PKCE challenge there, keeps the code for a minute as a hash bound to that challenge, and opens the session only when the app posts the code with its verifier to the new `POST /auth/oauth/exchange` — so the cookies land in the app, with 2FA still asked for. Both apps ask for the documents first and say so when a button is used without them. The iOS build does not offer it yet, because App Store rules require Sign in with Apple next to it.
