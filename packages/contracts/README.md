# @bitrate/contracts

OpenAPI TypeScript contracts generated from the running `@bitrate/api` processes and `@bitrate/notifications-service`, plus the shared auth-cookie names. The web apps use them through `openapi-fetch`.

| Export | Source |
|---|---|
| `@bitrate/contracts` | `src/api/v1.ts` (public API: listeners and artists) + `src/api/notifications-v1.ts` (notifications-service) + `auth-cookies.ts` |
| `@bitrate/contracts/admin` | `src/api/admin-v1.ts` (operator/admin API) |

## Regenerate

Start the API (`:3000`), the admin API (`:3007`) and notifications-service (`:3010`), then run:

```bash
pnpm --filter @bitrate/contracts gen:api
```

`OPENAPI_URL`, `ADMIN_OPENAPI_URL` and `NOTIFICATIONS_OPENAPI_URL` override the default `/swagger/json` addresses on those ports. Output is formatted with Biome, so the generated files are reproducible. Never edit the generated `src/api/*v1.ts` files by hand.
