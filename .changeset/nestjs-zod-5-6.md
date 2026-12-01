---
'@bitrate/api': patch
'@bitrate/contracts': patch
---

Upgraded `nestjs-zod` to 5.6.0 and served the OpenAPI document through its `cleanupOpenApiDoc`, replacing the local 5.5.0 patch for zod's `type: [x, "null"]` shorthand (BenLorantfy/nestjs-zod#473). The generated contracts keep every type; nullable fields regain the `uuid`, `date-time` and `uri` formats the patch dropped.
