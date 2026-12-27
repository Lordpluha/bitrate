# @bitrate/notifications-service

## 0.1.0

### Minor Changes

- e5993ab: Notifications are never lost any more: the API stores each one together with the follow, friend request or release that caused it and delivers it even after a restart. They can also be handed over to the new notifications service, which keeps them in its own database; the hand-over is off until an operator switches it on.

### Patch Changes

- Updated dependencies [e5993ab]
  - @bitrate/notification-contracts@0.1.0
