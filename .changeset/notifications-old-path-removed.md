---
'@bitrate/api': minor
'@bitrate/contracts': minor
'@bitrate/notifications-service': patch
---

Notifications now come only from the notifications service. The API no longer answers `/v1/me/notifications*` and no longer stores notifications itself: clients reach the service at the same address through the edge. The contracts include the service's routes, so client types stay the same.
