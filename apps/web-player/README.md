# @bitrate/web-player

The Bitrate listener app, served at <https://bitrate.me>. It runs on Next.js 16 (App Router) and React 19,
is organised by Feature-Sliced Design, and fetches data with TanStack Query over typed
OpenAPI clients (`openapi-fetch`). It uses `@bitrate/ui-react` for components and
`@bitrate/player` for playback. The dev port is 3001 and the API runs on :3000.

## Getting Started

Copy `.env.example` to `.env` first. Variables are validated by [`env.schema.ts`](env.schema.ts).

```bash
pnpm install
pnpm --filter @bitrate/web-player dev      # http://localhost:3001
pnpm --filter @bitrate/web-player build
pnpm --filter @bitrate/web-player start
```

## Checks

```bash
pnpm --filter @bitrate/web-player lint             # Biome
pnpm --filter @bitrate/web-player check-types
pnpm --filter @bitrate/web-player test:unit        # Vitest, unit project
pnpm --filter @bitrate/web-player test:int         # Vitest, integration project
pnpm --filter @bitrate/web-player test:e2e         # Playwright
pnpm --filter @bitrate/web-player test:player      # Playwright, player flows
pnpm --filter @bitrate/web-player test:screenshot  # Playwright route screenshots
```

Conventions are in [web-player-rules](../../.claude/rules/web-player-rules.md) and
[fsd-web-player](../../.claude/rules/fsd-web-player.md). Docs are in
[apps/docs › web-player](../docs/docs/applications/web-player/).
