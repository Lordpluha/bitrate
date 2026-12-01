---
'@bitrate/api': patch
---

Upgraded `nestjs-zod` to 5.6.0, which normalizes zod's `type: [x, "null"]` shorthand in the generated OpenAPI documents itself (BenLorantfy/nestjs-zod#473), and dropped the local patch that did the same for 5.5.0.
