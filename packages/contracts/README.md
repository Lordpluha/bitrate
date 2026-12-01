# @bitrate/contracts

OpenAPI TypeScript contracts generated from the running `@bitrate/api` processes, plus the shared auth-cookie names. The web apps use them through `openapi-fetch`.

| Export | Source |
|---|---|
| `@bitrate/contracts` | `src/api/v1.ts` (public API: listeners and artists) + `auth-cookies.ts` |
| `@bitrate/contracts/admin` | `src/api/admin-v1.ts` (operator/admin API) |

## Regenerate

Start the API (`:3000`) and the admin API (`:3007`), then run:

```bash
pnpm --filter @bitrate/contracts gen:api
```

`OPENAPI_URL` and `ADMIN_OPENAPI_URL` override the default `http://localhost:3000/swagger/json` and `http://localhost:3007/swagger/json`. Output is formatted with Biome, so the generated files are reproducible. Never edit `src/api/v1.ts` or `src/api/admin-v1.ts` by hand.
