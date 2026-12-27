---
'@bitrate/support-chat': minor
'@bitrate/web-player': minor
'@bitrate/web-artists': minor
'@bitrate/ui-react': minor
'@bitrate/support-core': minor
---

The support chat became its own app that the web player and the artists portal load at runtime, so a chat change no longer needs both apps released. The Support button in the artist dashboard opened the chat when it was available. The `SupportChat` component accepted a controlled `open` state, and its button and panel stayed above headers, the player, navigation and menus, and `PopoverClose` joined the popover parts.
