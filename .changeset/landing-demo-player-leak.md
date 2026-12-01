---
'@bitrate/web-player': patch
---

Fixed the landing demo's "Night Signal" track turning up in the real player: going from the landing straight into the app, or logging in, no longer restores the demo track. The landing demo now plays in a player store of its own and never touches the listener's player or saved session.
