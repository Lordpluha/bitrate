---
'@bitrate/support-core': minor
'@bitrate/ui-react': minor
'@bitrate/web-player': patch
'@bitrate/web-artists': patch
---

The landing's demo assistant with canned answers is gone, and the landing now shows the real support chat. On phones its button sits above the scene bar and hides on scenes where it would cover a block, as the demo's did. The app-wide chat button stays off `/`, and scrolling inside the chat no longer changes the landing's scene.

The support chat now says "The chat is temporarily unavailable. Try again later." when the support service does not answer: on a 5xx, or when no response arrives while the browser is online. Before, a server error showed "Something went wrong" and an unreachable API showed "You are offline". `failSupportTurn` takes the browser's online state, `SupportChatStatus` and `SupportChatLabels.status` gain `unavailable`, and `SupportChat` takes a `triggerClassName` for its button and marks its panel with `data-support-chat`.
