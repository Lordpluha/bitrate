# monorepo: detailed guidance

Read only the section needed for this task. The scoped rule
[../rules/monorepo.md](../rules/monorepo.md) owns the concise requirements.

# Monorepo conventions — Turborepo + pnpm

Working reference for the repository structure and cross-package tooling.

## Workspace topology

```
bitrate/
  apps/
    api/          NestJS backend — @bitrate/api
    web-player/   Next.js App Router — @bitrate/web-player
    web-artists/  TanStack Start artist-facing frontend — @bitrate/web-artists
    admin/        Angular 22 operator panel — @bitrate/admin
    desktop/      Tauri 2 + React — @bitrate/desktop
    mobile/       React Native + Expo — @bitrate/mobile
    docs/         Docusaurus 3 — @bitrate/docs
  packages/
    ui-react/         Shared React component library — also owns the design tokens,
                      hand-written as Tailwind @theme layers in src/styles/
    player/           Svelte 5 <bitrate-player> custom element — @bitrate/player
    contracts/        OpenAPI TypeScript types
    vite-svgr/        Vite SVG plugin
    svgr/             SVG → React converter
    converter/        Media conversion utilities
    ncs-parser/       NCS audio format parser
  infra/
    docker-compose.dev.yaml       local stack: infra by default, apps behind `--profile apps`
    docker-compose.prod.yaml      production stack
    docker-monitor.sh             health/resource/db/error reporting — see `task monitor:*`
    taskfiles/                    the tasks Taskfile.yml includes — dev/, prod/, k8s/
    nginx/                        reverse-proxy config for the dev and prod stacks
  biome.json      Root Biome config (extended by apps)
  turbo.json      Turborepo pipeline
  Taskfile.yml    Task runner — the only interface to Docker/db workflows
  pnpm-workspace.yaml
```

## Package manager

**pnpm only.** Never `npm install` or `yarn add`.

```bash
pnpm install                          # install all deps
pnpm add <dep> --filter @bitrate/api  # add to a specific package
pnpm --filter @bitrate/web-player dev # run a script in one package
```

### TypeScript 6 and `peerDependencyRules`

The repo is on TypeScript `^6.0.3` everywhere. Four transitive packages still declare a
`typescript@^5` peer — `openapi-typescript`, `tsconfck`, `i18next`, `@expo/require-utils` —
so a plain install printed four `unmet peer` warnings. `package.json` now declares TS 6
acceptable for exactly those four via `pnpm.peerDependencyRules.allowedVersions`.

This is not a suppression of a real break. `openapi-typescript@7.13.0` is the latest release,
its `^5.x` peer range is simply stale, and it was verified to generate correct output while
resolving `typescript@6.0.3`. **A peer cannot be given its own copy of a dependency** —
`pnpm.overrides` rewrites the requirement, not the resolution, so a scoped
`openapi-typescript>typescript` override only changes what the warning says. Do not
"fix" these warnings by downgrading the repo to TypeScript 5.

Three unrelated peers remain genuinely unmet and are **not** covered by these rules — leave
them visible until someone bumps them:

| Consumer | Wants | Installed |
|---|---|---|
| `openapi-react-query@0.5.4` (web-artists) | `openapi-fetch@^0.17.0` | `0.15.2` |
| `@swc/core` (docs) | `@swc/helpers@>=0.5.17` | `0.5.15` |
| `@swc/cli@0.8.1` (api) | `chokidar@^5.0.0` | `4.0.3` |

### `zod` is pinned, and the caret is not enough

Root `package.json` overrides `zod` to an exact `4.4.3`. Every workspace declares
`^4.4.3`, but a caret happily resolves upward, and **`@hookform/resolvers@5.4.0` cannot type
zod ≥ 4.5**: its `zodResolver` overloads check `_zod.version.minor`, so a 4.5 schema fails with
`Type '4' is not assignable to type '5'` in `packages/ui-react` and anywhere else the resolver
is used. Nothing in the source changes; only the resolved version does, which makes this break
appear out of a plain `pnpm install` on an unrelated branch.

Lifting the pin means bumping `@hookform/resolvers` first — `5.9.1` declares
`zod: ^3.25.0 || ^4.0.0` and drops the minor check. Do the two together or not at all.

`@tanstack/react-query` is pinned for the same reason, and its failure was the nastiest of the
three. Raising it in **one** app left two copies resolved — 5.101.0 and 5.102.8 — and React
context is per-copy, so `QueryClientProvider` set the client on one instance while every
`useQuery` read from the other. The web player's login page died with **"No QueryClient set, use
QueryClientProvider to set one"**, a message that points at the provider tree rather than at the
dependency graph, and it survived `biome ci`, `check-types` and the whole unit suite — only the
Playwright E2E caught it. Any library holding React context (`react-query`, `react-hook-form`, a
theme provider) fails this way rather than loudly.

```bash
# what to look for before blaming the provider tree
grep -oE "react-query@5\.[0-9.]+" pnpm-lock.yaml | sort -u   # more than one line is the bug
```

The same hazard applies to `openapi-fetch`, without a pin to protect it. `nodeLinker: hoisted`
means one resolved version serves every workspace, so raising it in **one** app raises it for
`web-player` too — and 0.17's stricter `paths` generics turn roughly thirty of that app's
query hooks into `never`. That is why the unmet peer above is left visible rather than
fixed in one app.

### Angular's Babel 8 is not everyone's `@babel/core`

Angular 22 pins `@babel/core@8.0.1`. With `auto-install-peers`, pnpm hands that copy to any
**unowned** `@babel/core` peer it re-resolves, and Babel-7 plugins then refuse to run. The fix is to
own the peer in the consuming workspace, never to override Angular's pin: `apps/mobile` (Expo,
`react-native-worklets`) and `apps/api` (`ts-jest` → `babel-jest`) both declare
`@babel/core: ^7.29.0` for this reason. Neither is imported anywhere; do not remove either as
unused.
`apps/web-player`'s optional `next` peer is still unowned: a from-scratch resolve wires `next` to
8.0.1, and the committed lockfile does not.

The drift is sticky: once a lockfile records a floated peer, later installs keep it. When a change
re-resolves unrelated workspaces, rebuild the lockfile from the last good one rather than trying to
patch it:

```bash
git show HEAD:pnpm-lock.yaml > pnpm-lock.yaml && pnpm install --lockfile-only
grep -cE "(^|[ ('])typescript@7\." pnpm-lock.yaml   # the repo is TS 6: expect 0
```

## Root scripts

| Command | What it does |
|---------|-------------|
| `pnpm dev` | Start all apps (needs postgres + redis running) |
| `pnpm build` | Build all packages + apps in dependency order |
| `pnpm lint` | Biome lint all — a **gate**: `--error-on-warnings`, never writes |
| `pnpm lint:fix` | Per-package autofix (`biome lint --write`) — the opt-in mutating form |
| `pnpm format` | Biome format all |
| `pnpm check-types` | `tsc --noEmit` in every workspace that has the script |
| `pnpm knip` | Detect unused files, exports, and dependencies |
| `pnpm test` | `turbo run test` in every workspace that has the script |
| `pnpm commit` | Interactive Conventional Commits wizard |

There are **no `pnpm docker:*` scripts**. Docker, database, and monitoring workflows live
in `Taskfile.yml` only — see "Task runner" below. Do not reintroduce a pnpm script that
wraps a compose command; that split is what let `docker:logs:web` point at a service name
that had not existed for months.

## Task runner

[`task` (go-task)](https://taskfile.dev/installation/) is a required tool, and `Taskfile.yml`
at the repo root is the single interface for anything involving Docker. `task` with no
arguments lists every task with its description.

The root file holds only the shared vars (`DC_DEV`, `DC_INFRA`, `DC_PROD`, `API_RUN`,
`K3D_CLUSTER`, `K8S_NS`), the cross-cutting tasks (`init*`, `clean:dist`, `prune`, the
internal `_url`) and one `includes:` entry per group. Each group is its own file under
`infra/taskfiles/` — `dev/` for the local compose stack and native apps, `prod/prod.yml`,
`k8s/k8s.yml` with `k8s/backup.yml` nested in it. They live under `infra/` because the deploy
rsyncs exactly `infra/` and `Taskfile.yml` to the production host, and every included file
must exist there for `task prod:deploy` to load. A group is a namespace, not a prefix in the
file: `prod:deploy` is the `deploy` task of `prod/prod.yml`, and a task calls a sibling as
`task: migrate` and a root task as `task: :_url`.

| Group | Covers |
|---|---|
| `infra:*` | `docker-compose.dev.yaml` without a profile — postgres, postgres_test, redis, seaweedfs |
| `dev:*` | `docker-compose.dev.yaml --profile apps` — the full app stack |
| `prod:*` | `docker-compose.prod.yaml` |
| `db:*` | Prisma inside the `api` container; `:native` variants run it on the host |
| `shell:*` | a shell (or psql) inside one container |
| `mobile:*`, `desktop:*` | the profile-gated services |
| `monitor:*` | wrappers over `infra/docker-monitor.sh` — health, resources, db, errors |
| `app:*` | thin mirrors of the root pnpm scripts |
| `observability:*` | the `observability` profile — Prometheus, Grafana, Loki, exporters |
| `worker:*` | the dev transcode worker's logs |
| `k8s:*`, `k8s:backup:*` | the local k3d cluster, production manifests, backup CronJobs |
| `init`, `init:native` | first-run setup, all-Docker or infra-only |

Conventions worth keeping when editing them: destructive tasks declare `prompt:`, and tasks
never restate a value another file owns. Database credentials come from the container's own
environment (`POSTGRES_USER`/`POSTGRES_DB`), so an override in `.env` cannot silently break
them; host ports come from `docker compose port` through `_url`, never a copied compose
default; the k3d cluster name and namespace are read from `infra/k8s/k3d.yaml` and the base
kustomization. Env files are passed to the tool that reads them (`--env-file`,
`--from-env-file`, compose's own `infra/.env`), not loaded with a global `dotenv:`: that would
export compose values into `app:dev`, where they beat the apps' own `.env`.

`check-types` runs in `api`, `desktop`, `mobile`, `docs`, `web-player`,
`web-artists`, `ui-react`, `player`, `contracts`, and `ncs-parser`. The remaining packages
(`converter`, `svgr`, `vite-svgr`) have no
`tsconfig.json`, so there is nothing to check — that is deliberate, not a gap to fill.
`player`'s `check-types` runs `svelte-check`, not `tsc --noEmit` — it is the only workspace
that needs to type-check `.svelte` files, which plain `tsc` cannot parse.

Both `check-types` and `test` declare `dependsOn: ["^build"]` in `turbo.json`, because
`web-player` and `web-artists` resolve `@bitrate/ui-react` through its built
`dist/types/index.d.ts`. Without that edge a stale `dist/` makes `pnpm check-types` fail on
components that exist in `src/` — do not remove it.

## Recommended local dev setup

```bash
# First run: infra + migrations + seed + apps
task init:native

# Afterwards
task infra:up   # infra in Docker
pnpm dev        # apps natively
```

## Turborepo pipeline

`turbo.json` defines the dependency graph. `pnpm build` runs packages before apps. `dependsOn: ["^build"]` means `web-player` builds after `ui-react`. Don't break this ordering by adding manual build scripts.

## Asset generation pipelines

These must be re-run when source data changes:

```bash
# SVG sources in packages/ui-react/assets/icons/ are converted into
# src/icons/svgr/ by the svgr plugin in vite.config.ts during
pnpm --filter @bitrate/ui-react build

# After changing API endpoints (API must run on :3000)
pnpm --filter @bitrate/contracts gen:api
```

`openapi-typescript@7.13.0` — the latest release — still declares `peerDependencies:
{ typescript: "^5.x" }`, while this repo ships TypeScript 6. That range is stale, not a real
incompatibility: the generator touches the compiler API only through `ts.factory` and the
printer, both unchanged in 6.0, and generating against a spec on 6.0.3 produces correct
nullable fields, literal unions, and `operations` entries. Root `package.json` records that
in `pnpm.peerDependencyRules.allowedVersions`. **Do not "fix" the warning by downgrading
TypeScript** — re-run the generator and re-verify before changing either version.

## Cross-package imports

Use workspace package names, not relative paths:

```ts
import type { ApiPaths } from '@bitrate/contracts'
import { Button } from '@bitrate/ui-react'
```

## Adding a new package

1. Create `packages/<name>/` with `package.json` (name: `@bitrate/<name>`).
2. Add to `pnpm-workspace.yaml` packages list.
3. Add a `tsconfig.json`.
4. Add a reference in `turbo.json` if it has a `build` step.
5. Run `pnpm install` to link.

## Documentation ownership

- Root onboarding: `README.md`, `CONTRIBUTING.md`, `CODE_STYLE.md`.
- Working agent/human rules: `CLAUDE.md` and `.claude/`.
- Durable decisions: `apps/docs/docs/architecture/`.
- Design/accessibility contracts: `apps/docs/docs/brand/`.
- Published product/developer guides: `apps/docs/docs/`.

Do not create a second contradictory source of truth; link to the canonical layer.

**Link, don't restate.** `apps/docs/docs/applications/*/overview.md` and
`apps/docs/docs/getting-started/architecture.md` are human onboarding pages — a short
summary plus a link to the owning ADR or rule file. Do not reproduce a full FSD layer tree,
module folder tree, or tech-stack list that a specific `.claude/rules/*.md` or
`.claude/rules/*.md` file already owns; that tree drifts the moment the rule file changes,
since no agent workflow reads `apps/docs/` while implementing (see
[ADR-0011](../../apps/docs/docs/architecture/0011-retire-apps-web.md), a real incident this
caused, and [ADR-0013](../../apps/docs/docs/architecture/0013-docs-sync.md)). Run
`/br-sync-docs` periodically to catch drift before it goes stale for months.

## Environment variables

Three sources, and only three. There is **no repository-root `.env`** and no root template —
do not reintroduce either.

| Where a value is needed | Where it comes from |
|---|---|
| Deploy and CI | GitHub environment secrets and variables, referenced as `${{ secrets.NAME }}` / `${{ vars.NAME }}` and passed to a step through `env:` |
| A developer running one app natively | That app's own `.env`, seeded from its own `apps/<app>/.env.example` |
| The Docker stacks | The `:-default` values written into `infra/docker-compose.*.yaml` |

Every variable in `docker-compose.dev.yaml` is declared with a default, so the stack comes
up on a clean checkout with no env file present;
`docker compose -f infra/docker-compose.dev.yaml config -q` exits 0 with nothing to read.
Override one by exporting it in the shell — a shell variable beats the compose default.
`Taskfile.yml`'s `infra:*` and `dev:*` therefore pass no `--env-file`; adding one back makes
every `task dev:*` fail with `couldn't find env file` on a clean checkout.

`docker-compose.prod.yaml` is the exception on both counts. It defaults **nothing**
(`DOMAIN`, `DATABASE_URL`, `JWT_SECRET`, `POSTGRES_*`, `REDIS_PASSWORD`, `WEB_HOST`,
`NEXT_PUBLIC_*`), and `DC_PROD` **keeps** `--env-file .env`. That is not a leftover: the deploy
workflow renders those values from GitHub environment secrets into `$HOME/bitrate/.env` on the
server (mode 600), rsyncs `infra/` and `Taskfile.yml` beside it, and runs `task prod:deploy`
there. That file is a deploy artifact on the target host, never a repository file — **do not
"tidy" the flag away, it breaks production deploys.** `config` failing on `DOMAIN` outside a
deploy is the guard working.

A CI job that needs a non-default value sets it as job- or step-level `env:` so compose picks
it up through shell interpolation. Do **not** write a root `.env` in a workflow: with
`-f infra/...` the project directory is `infra/`, so compose looks for `infra/.env` and
ignores a root one entirely — a root `.env` written by a CI step is silently dead.

The API validates its own env at startup via Zod (`apps/api/env.schema.ts`). Required API
vars: `DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`, `JWT_SECRET`, `WEB_HOST`.

## Pre-push hook

`lefthook` runs a full monorepo build before push. Alternatives:
```bash
WEB_ONLY=true git push   # build only api + web-player + ui-react
LEFTHOOK=0 git push      # skip hooks (hotfixes/docs only)
```
