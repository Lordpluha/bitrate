# @bitrate/notifications-service

## 0.1.1

### Patch Changes

- fef2242: Notifications now come only from the notifications service. The API no longer answers `/v1/me/notifications*` and no longer stores notifications itself: clients reach the service at the same address through the edge. The contracts include the service's routes, so client types stay the same.

## 0.1.0

### Minor Changes

- e5993ab: Notifications are never lost any more: the API stores each one together with the follow, friend request or release that caused it and delivers it even after a restart. They can also be handed over to the new notifications service, which keeps them in its own database; the hand-over is off until an operator switches it on.

### Patch Changes

- Updated dependencies [e5993ab]
  - @bitrate/notification-contracts@0.1.0
