# @bitrate/support-chat

## 0.1.2

### Patch Changes

- Updated dependencies [7e99d76]
- Updated dependencies [ee2cb4f]
  - @bitrate/support-core@0.5.0

## 0.1.1

### Patch Changes

- 2b95429: Updated the microfrontend protocol packages that load the support chat (`@lordpluha/mfecp-*`) to 0.6.0.
- Updated dependencies [cc79f2f]
  - @bitrate/ui-react@1.6.1

## 0.1.0

### Minor Changes

- 00a7fbf: The support chat became its own app that the web player and the artists portal load at runtime, so a chat change no longer needs both apps released. The Support button in the artist dashboard opened the chat when it was available. The `SupportChat` component accepted a controlled `open` state, and its button and panel stayed above headers, the player, navigation and menus, and `PopoverClose` joined the popover parts.

### Patch Changes

- Updated dependencies [00a7fbf]
- Updated dependencies [9f6138e]
  - @bitrate/ui-react@1.6.0
  - @bitrate/support-core@0.4.0
