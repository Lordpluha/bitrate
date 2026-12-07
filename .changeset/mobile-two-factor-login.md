---
'@bitrate/mobile': patch
---

Signing in to an account with two-factor authentication asked for the code again. The app waited for a pending token in the login response that the API keeps in an httpOnly cookie, so it treated a 2FA account as signed in. It now opens the code step whenever the API says a code is required and verifies with the cookie, as the web player and desktop app do.
