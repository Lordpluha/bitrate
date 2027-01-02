# CI/CD Workflows

Current workflow map for .github/workflows.

## Core Principles
- Workflows are organized by domain with one entry workflow per domain.
- Entry workflows stay thin (triggers + routing), while reusable workflows contain implementation logic.
- Complex domains are split into orchestration reusable workflows and smaller atomic reusable blocks.
- Shared setup logic is reused via composite actions:
  - .github/actions/setup-node-pnpm
  - .github/actions/setup-docker

### Security conventions

- **`permissions:` is always explicit**, never left to the repository default. The release and
  deploy workflows declare `permissions: {}` at workflow level and let each job ask for exactly what
  it needs. No job in this repository holds `actions: write`.
- **No `${{ }}` inside a `run:` block** in the release or deploy chain. Values arrive through
  `env:` and are read as `"$VAR"`, so nothing can be spliced into a shell word. (Some older
  mobile and desktop reusables still interpolate workflow-authored inputs directly;
  none of them read attacker-controlled context, but new code should not copy the pattern.)
- **Every third-party action is pinned by full commit SHA** with a `# vX.Y.Z` comment (zizmor's
  blanket `unpinned-uses` policy). Dependabot's `github-actions` updates bump the SHA and the
  comment together. In-repo actions and reusable workflows use the self-repository form
  `uses: $/.github/...`, which GitHub resolves at the workflow's own commit and counts as pinned.
- **`actions/checkout` runs with `persist-credentials: false`.** No job pushes through the
  checkout's credential: tags, releases and back-merge PRs all go through the API.
- **No secret is ever interpolated into a `run:` string, a step `name`, an artifact or a cache
  key.** Secrets travel through `env:`.

## Workflow Quick Review

### Monorepo gates (every PR)
- monorepo.yml — repository-wide gates. `pull_request` into develop/master with **no path
  filter**, plus a push filter on the shared toolchain (root manifests, `turbo.json`,
  `biome.json`, `.knip.json`, `tsconfig*`, `Taskfile.yml`, `scripts/**`) and
  `workflow_dispatch` with a switch per gate.
- monorepo_reusable.yml — three independent jobs: `pnpm lint`, `pnpm check-types`, `pnpm knip`.
  This is the only workflow that runs knip outside the release cut, and the only one a
  root-config-only change triggers at all — every other check workflow is path-filtered to one
  app or package.

- pr_scope.yml — the PR scope gate: `pull_request` into develop, also on `labeled` /
  `unlabeled` so the `pr-scope/exempt` label takes effect without a push.
- pr_scope_reusable.yml — runs `scripts/check-pr-scope.mjs` (one workspace, ≤ 200 files,
  ≤ 3000 lines; generated output ignored). Skipped for `release/`, `backmerge/`,
  `changeset-release/` and `dependabot/` branches and for the exempt label;
  `pr-scope/multi-workspace` lifts only the workspace limit (one user-approved feature).

Knip's explicit entries include package source exports, platform-specific mobile files, CSS,
service workers, and tests invoked through compiled JavaScript. Storybook loads only
`main.ts` as configuration; its JSX preview is scanned as an entry. The narrow dependency
exceptions cover Knip's Docusaurus search-theme name expansion and its assumption that every
Expo app installs `expo-updates`. Playwright comes from the test workspaces; EAS is installed
by the Expo workflow action.

- mutation.yml — mutation tests (ADR-0083): changed lines on a `pull_request` into develop, every
  touched workspace on a push to develop, everything on `workflow_dispatch`. Its `workspace` input
  measures one workspace on any branch. No path filter on pull requests, so `Mutation Score` always
  reports and can be a required check.
- mutation_reusable.yml — plans one job per workspace or shard (`scripts/mutation/plan.mjs`), runs
  Stryker, then `Mutation Score` merges the reports and enforces the 80% minimum.

### API
- api.yml — API pipeline entry workflow.
- api_reusable.yml — reusable implementation for API jobs.

### Notifications service
- notifications_service.yml — entry workflow for apps/notifications-service and the two
  notification packages.
- notifications_service_reusable.yml — Docker build, and beside it lint, types and e2e tests on
  a real RabbitMQ and PostgreSQL.

### Web Player
- web_player.yml — Web Player pipeline entry workflow.
- web_player_reusable.yml — Biome, typecheck, Vitest, Playwright E2E, and Docker build.

  On a `pull_request` run — and **only** there — the `Select impacted Playwright specs`
  step narrows the two Playwright suites to the specs the diff can reach, through
  [sniffler](https://github.com/callstackincubator/sniffler) and
  `apps/web-player/scripts/select-playwright-tests.mjs`. The `develop`, release-rebuild
  and hand-dispatched runs skip that step entirely and keep running everything; a
  skipped step's outputs are empty strings, and each downstream `!= 'false'` gate reads
  that as "run it".

  **The selector fails open.** An unresolvable base ref, a sniffler crash, an
  unparseable answer, a changed file the import graph cannot model (a lockfile, CSS, any
  other workspace), or a spec on disk missing from `apps/web-player/.sniffler/test-map.json`
  all end in the full suite plus a `::warning::` naming the reason. It never reports
  "nothing to run" because something went wrong — only after a clean analysis of a diff
  that is entirely web-player TypeScript.

  **A new Playwright spec must be added to `apps/web-player/.sniffler/test-map.json`,**
  listing the route files it exercises. Until it is, every PR falls back to the full
  suite and says so in the log.

### Web Artists
- web_artists.yml — Web Artists pipeline entry workflow.
- web_artists_reusable.yml — reusable implementation for Web Artists jobs.

### Admin (admin.bitrate.me)
- admin.yml — operator panel entry workflow. Path-filtered on `apps/admin/**` **and**
  `packages/ui-react/**`: the Angular app renders none of that package's React components but
  imports `@bitrate/ui-react/themes.css` as its design tokens, so a token change has to rebuild
  this image.
- admin_reusable.yml — ESLint (this app is on angular-eslint, **not** Biome, so `pnpm lint` at
  the root does not cover it), `tsc --noEmit`, `ng test` (Vitest through `@angular/build:unit-test`
  in jsdom), then the apps/admin/Dockerfile image build (`target: production` — nginx serving the
  prebuilt SPA on 3005) and publish.

### Mobile
- mobile.yml — Mobile pipeline entry workflow.
- mobile_reusable.yml — Mobile orchestration reusable workflow.
- mobile_expo_reusable.yml / mobile_web_reusable.yml — smaller reusable Mobile blocks.
- mobile_eas.yml — hand-run EAS builds (platform, profile).

### Desktop
- desktop.yml — Desktop pipeline entry workflow.
- desktop_native_reusable.yml — native Tauri build on all three OSes.
  There is no desktop Docker image: it never built and nothing deployed it.

### UI React / Visual Tests
- ui_react.yml — UI React entry workflow: checks only; the Storybook image is storybook.yml.
- ui_react_reusable.yml — Biome, design tokens, unit, integration, snapshot and accessibility.
- ui_react_screenshots.yml — hand-run Chromium screenshot tests.

### Player (`<bitrate-player>`)
- player.yml — checks-only entry workflow for packages/player; it publishes no image. Filtered
  on the package **and** the root `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`,
  `.npmrc` and `scripts/check-design-tokens.mjs`: a lockfile change can move this package's
  Svelte/Vite/Playwright toolchain without touching its directory, and the token script scans it.
- player_reusable.yml — six independent jobs, none gated on another: ESLint (this package is on
  ESLint, **not** Biome), `svelte-check` + `tsc`, `check:tokens`, Vitest `unit` (jsdom) and `node`
  (SSR import), Vitest `browser` in Chromium, and the Vite build followed by a static Storybook
  build (`storybook:build`; a compile gate — the image is storybook.yml). Chromium is installed
  through the package's own `playwright` (`pnpm --filter @bitrate/player exec playwright install`) so its
  revision matches the provider that drives it. No release gate runs Vitest, so nothing else
  needs a browser.

### Storybook (ui.bitrate.me)
- One composed catalogue: the ui-react Storybook is the host at `/` and composes the player
  (`/player/`) and admin UI kit (`/admin/`) Storybooks as root-relative refs
  (packages/ui-react/.storybook/main.ts). The frameworks differ (React, Svelte, Angular), so each
  is built separately; all three land in one image on one origin, so no CORS is involved.
- storybook.yml — image-only entry workflow (`storybook-pr` / `storybook-develop` /
  `storybook-master`), filtered on packages/ui-react, packages/tailwind, packages/player and
  apps/admin. Each package's own workflow still runs its checks and builds its Storybook as a
  compile gate. Only the image jobs get packages: write.
- storybook_reusable.yml — builds packages/ui-react/Dockerfile (target: production), which runs
  the three `storybook:build`s through turbo one at a time, and publishes it. Only
  develop/master export the registry build cache; a PR reads it and leaves nothing behind in
  GHCR.

### Docs (docs.bitrate.me)
- docs.yml — Docs pipeline entry workflow.
- docs_reusable.yml — Docusaurus typecheck plus the apps/docs/Dockerfile
  (target: production) image build and publish.

### Database image
- postgres_image.yml — builds infra/postgres (postgres:16-alpine + pgvector), smoke-tests the
  extension, scans it and pushes it to GHCR under the tag infra/docker-compose.prod.yaml pins.
  Not part of a release: the tag is immutable unless re-published by hand (ADR-0080).

### Release (changesets)

Four workflows, and one claim holds the whole thing together: **a human merging the release pull
request is what starts the build and the deploy.** A merge performed on github.com is authenticated
as that person, so the push to `master` it produces raises a push event and creates workflow runs
normally — which a `GITHUB_TOKEN` push does not. See
[ADR-0029](../../apps/docs/docs/architecture/0029-release-pr-merged-by-a-human.md); operator
procedures live in
[apps/docs → Deployment § 7](../../apps/docs/docs/infrastructure/deployment.md#7-releasing).

- release.yml / release_reusable.yml — **the cut**. `workflow_dispatch` with a `dry_run` input.
  Derives the product version, creates `release/v<x.y.z>`, merges `master` into it, runs
  `changeset version`, lands one **signed** commit, runs the layer-1 gates, opens the pull request.
- release_publish.yml / release_publish_reusable.yml — **the publish**. `on: push: branches:
  [master]`. Tag, GitHub Release, six images, deploy, back-merge pull request — five `needs:`-
  ordered jobs of one run.
- release_images.yml / release_images_reusable.yml — **image rebuilds** for a version tag.
  `on: push: tags: ['v*']` plus `workflow_dispatch`.

```
human runs [release] Cut Release PR  (workflow_dispatch)
   |
   |  derive v<x.y.z> from the AUTHORED changesets
   |  create release/v<x.y.z>, POST /merges master into it   <- signed
   |  changeset version + product version into root package.json
   |  createCommitOnBranch                                   <- signed, ONE commit
   |  gates: install --frozen-lockfile, lint, check-types, build
   |  statuses: bitrate/release-version, bitrate/release-gates
   |  gh pr create --base master
   v
human approves and merges the pull request
   |
   v  push event on master, authored by that human
   |
   |  release_publish.yml
   |    1. resolve          root package.json version; stop if v<version> is already a tag
   |    2. tag-and-release  annotated tag + GitHub Release, notes diffed from the previous v* tag
   |    3. images           six images at :v<x.y.z>, :<sha>, :master
   |    4. deploy           production environment approval, then the server
   |    5. back-merge       PR backmerge/v<x.y.z> -> develop  (needs 2, NOT 4)
   v
human merges the back-merge PR, and develop carries the bumps again
```

#### Seven things that are easy to break

- **Nothing in this chain may use `git commit`.** `master` and `develop` both have
  `required_signatures: true`. A commit made on a runner is unsigned, pushing it to `release/*`
  succeeds, and the merge into `master` is then refused with `Commits must have verified
  signatures`. The version commit is created with GraphQL `createCommitOnBranch` and the branch
  merge with `POST /repos/{owner}/{repo}/merges`, both of which GitHub signs with its own key. Both
  were measured: `verified: true, reason: valid`, against `git commit`'s `verified: false, reason:
  unsigned`. Squash-merging happens to launder an unsigned commit, which is exactly why relying on
  it is wrong — it breaks the day someone picks "Create a merge commit".
- **The release pull request is opened by the workflow, so no `pull_request` workflow runs on it.**
  That is Route B, and it is forced: `master` requires one approving review and GitHub forbids
  approving your own pull request, so a human-opened release PR would need an admin bypass every
  time. The two commit statuses are the gate that replaces the suites, and they have to be
  registered as required checks by an admin, against the branch-protection API by hand.
  `GITHUB_TOKEN` cannot do it (no `administration` scope) and the UI cannot either (its picker only
  offers checks seen in the last seven days).
- **The version is derived from `.changesets[].releases[].type`, never `.releases[].type`.** The
  first is what a human wrote; the second is Changesets' resolved plan and includes the patch bumps
  it generates for *dependents*, so deriving from it would let a change inflate the product version
  by travelling along a dependency edge. At the v1.0.0 cut the authored set was 33 major /
  34 minor / 59 patch across 74 changesets, while the resolved plan was 13 x major -- which is
  what the distinction costs when it is got wrong.
- **A release rebuilds all six services, path filters and all.** `infra/docker-compose.prod.yaml`
  pulls every service at one shared `${IMAGE_TAG}`, so a service that skipped its build would have
  no image under the version tag and `compose pull` would fail on it. That is why
  `release_images_reusable.yml` exists at all rather than a tag trigger on the six per-app
  workflows: GitHub ANDs `on: push: paths:` with `on: push: tags:` inside one `push` block, so a tag
  trigger there would be path-filtered.
- **The tag the publish run creates raises no `push: tags` event**, because it is created with
  `GITHUB_TOKEN`. That is why the images and the deploy are `needs:` jobs of that run rather than
  workflows woken by the tag. `release_images.yml`'s and `deploy.yml`'s tag triggers are alive for a
  *human-pushed* tag — a rebuild and a rollback.
- **The back-merge's head is `backmerge/v<x.y.z>`, not `master`.** `develop` has
  `require_last_push_approval`, and the last push to `master` was the release merge — by the very
  person who then has to approve the back-merge. A bot-created branch makes the bot the last pusher.
- **A push to `master` carrying no release does nothing.** `resolve` reads the root
  `package.json` version and stops if `v<version>` is already a tag. No workflow pattern-matches a
  commit subject any more; the previous design answered the same question in seven `if:` conditions.

**Nothing publishes to npm.** Every workspace is `"private": true` and `.changeset/config.json`
sets `access: "restricted"`. The output of a release is version numbers, changelogs, tags, a GitHub
Release and six images — there is no publish step missing.

`privatePackages.tag` in `.changeset/config.json` is what makes the per-workspace tags exist at all.
Changesets defaults it to `false`, and with every workspace private that made `changeset tag` a
silent no-op; the repository had exactly one tag after seventy changesets had accumulated.

#### Tags

| Tag | Mutability | Use |
|---|---|---|
| `:master` | **moves** with every release | convenience pointer at the current release; **never** a rollback target |
| `:<sha>` | immutable | tracing an image back to a commit |
| `:v<x.y.z>` | immutable | what `IMAGE_TAG` is pinned to; **the** rollback handle |

`release_images.yml` deliberately does **not** republish `:master`, so rebuilding an older release
cannot drag the moving pointer backwards.

Semantic versions do not sort as text. Every listing uses a version sort:
`git tag -l 'v*' --sort=-v:refname`, never `--sort=-refname`, which puts `v1.10.0` before `v1.9.0`.

### Deploy (production)
- deploy.yml — production deploy entry workflow. `on: push: tags: ['v*']` **plus**
  `workflow_dispatch` with a `full` / `redeploy` / `health-only` mode and an `image-tag` input.
- deploy_reusable.yml — optionally waits for this ref's images, renders the server's `.env` from
  the deploy environment's secrets and variables (including `IMAGE_TAG`), pushes `infra/`
  and `Taskfile.yml`, runs `task prod:deploy` and `task prod:migrate`, then probes the
  public endpoints.

Seven things about it are easy to get wrong:

- **There is no push-to-master trigger, and that is not a loosened gate.** It used to run on every
  push to `master` and guess which push was a release by matching the commit subject. That path only
  ever fired when a PAT wrote the version commit. On the release path the deploy is now a `needs:`
  job of `release_publish.yml`; the tag trigger covers a hand-pushed tag and a rollback.
- **On a tag push there is no `inputs` context**, so every `inputs.*` reference in `deploy.yml`
  reads as an empty string. `wait-for-images` and `run-deploy` therefore name the push case
  explicitly (`github.event_name == 'push' || ...`); a bare `inputs.mode == 'full'` would evaluate
  false on a tag push and silently skip the wait for that tag's images.
- **`IMAGE_TAG` is rendered into the server's `.env` on every deploy.** Precedence: the
  `image-tag` input, then this run's own tag name when at a tag, then `master`.
  It is one value for the whole stack because the compose file has one `${IMAGE_TAG}`.
  A rollback is therefore a run at an older version tag and nothing else — including
  `infra/`, the nginx templates and the Taskfile, which are checked out from that tag too.
- **The ref must be `master` or a `v*` tag that is an ancestor of `origin/master`.** The ancestry
  check is why the deploy's checkout uses `fetch-depth: 0`; without it anyone able to push a tag
  could deploy any tree.
- **The environment is the approval gate.** The deploy job declares
  `environment: ${{ inputs.environment }}`, and `deploy.yml` passes `production`. Until that
  environment exists in repository settings *with a required reviewer*, the job runs
  unattended — declaring it is not itself a gate.
- **Configuration is environment-scoped**, which is why the caller passes `secrets: inherit`. A job
  that calls a reusable workflow may not declare `environment:` — GitHub allows only
  `name`/`uses`/`with`/`secrets`/`needs`/`if`/`permissions`/`strategy`/`concurrency` there. The
  caller therefore has no environment, so an explicit
  `secrets: JWT_SECRET: ${{ secrets.JWT_SECRET }}` mapping would resolve against repository scope
  and pass an empty string. `inherit` defers resolution to the called workflow's `deploy` job, which
  does carry the environment. The trade is that `inherit` exposes every repository secret to
  `deploy_reusable.yml`, not just the eleven the deploy uses.
- **The health job has no environment, on purpose, and so cannot read `vars.DOMAIN`.**
  Protection rules apply per job, so giving it one would create a second pending deployment
  and could leave a deploy approved but never verified. The domain instead travels as a
  `domain` output of the deploy job. That is also why the deploy job runs in *every*
  mode — including `health-only` — with `inputs.run-deploy` gating its individual
  server-touching steps rather than the job: it is the only place environment-scoped config
  resolves.
- **The deploy pushes `infra/` and `Taskfile.yml` to the server rather than having the server
  `git fetch`.** Anonymous git traffic from the VPS is throttled intermittently; a failed
  fetch would leave the old compose file and nginx templates in place while newer images
  are pulled, which is exactly the mismatch the step exists to prevent. `.deployed-commit`
  in the server's checkout records which commit is live.

#### Sentry attribution

The deploy renders two extra names into the server's `.env`:

| Name | Value | Why |
|---|---|---|
| `SENTRY_RELEASE` | `bitrate-api@<version of @bitrate/api>` | Names a released version with a changelog entry and a tag, not an arbitrary SHA. A forward slash is illegal in a Sentry release name, which is why it is not `@bitrate/api@…`. |
| `SENTRY_ENVIRONMENT` | the `environment` input, i.e. `production` | Labels events by deploy target without depending on `NODE_ENV` being set correctly, and gives a future `staging` correct labels for free. |

**Both are inert until `infra/docker-compose.prod.yaml` lists them in the `api` service's
`environment:` block.** Compose passes through only the names that list carries; writing
them into `.env` first is harmless and makes that a one-line change.

Publishing the release to Sentry — the deploy marker, commit association, and a place to
attach source maps — is separate and currently **off**. It needs a `SENTRY_AUTH_TOKEN`
secret plus `SENTRY_ORG` and `SENTRY_PROJECT` variables on the `production` environment.
A probe step checks all three and the publish step is skipped when any is missing; it never
fails, because by that point production is already live and a red run would suggest a
rollback is needed. `set_commits` is `skip` on purpose: `auto` needs the Sentry GitHub
integration or a full git history and fails the step when it has neither.

Source maps are **not** uploaded. `apps/api/tsconfig.json` sets `sourceMap: true`, so the
maps exist inside the image, but the deploy runner has a checkout and no build output. That
upload belongs in `api_reusable.yml` alongside the Docker build, which would mean extracting
`dist/**/*.map` from the built image — a separate change, and one worth making only after the
auth token exists.

`workflow_run` was rejected for the image wait and is still rejected: it runs with repository
secrets in a context the caller does not choose, and it would reintroduce exactly the implicit
coupling this chain removed.

### Installable apps on the Release page

- release_apps_reusable.yml — builds at the release tag and attaches to its GitHub Release:
  Tauri installers (x64 and ARM64 AppImage/.deb/.rpm, x64 .msi/.exe, ARM64 .exe, universal .dmg for
  Apple silicon and Intel) and an Android APK built with
  Gradle on the runner. Versions are pinned to the tag (Android `versionCode` = `MMmmpp`).
  Called by release_publish_reusable.yml (`apps` job, parallel to the images, not gating the
  deploy).
- release_apps.yml — hand-run backfill/retry for an existing tag (`--clobber` replaces assets).

iOS is not attached: an .ipa cannot be installed from a download.

| Secret | Notes |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 upload.jks`. Without it the APK keeps the debug signature (`…-android-debug-signed.apk`) and every release needs an uninstall first. |
| `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD` | For the keystore above. Never rotate the key: Android refuses updates signed by a different one. |
| `APPLE_CERTIFICATE` | `base64 -i DeveloperID.p12` of a **Developer ID Application** certificate. Signs the macOS app. Without it the .dmg is only ad-hoc signed and Gatekeeper blocks its first launch. |
| `APPLE_CERTIFICATE_PASSWORD` | The password the .p12 was exported with. |
| `APPLE_ID` / `APPLE_PASSWORD` / `APPLE_TEAM_ID` | Notarize the signed app. `APPLE_PASSWORD` is an app-specific password. Without them the app is signed but not notarized, and macOS still warns. |

Windows installers are unsigned (no Authenticode certificate), so SmartScreen warns on first
launch.

### Security
- security.yml — security checks on PRs, develop/master pushes and a weekly schedule.
- security_reusable.yml — one scanner per area, so nothing is reported twice and nothing is
  unowned (the table at the top of the file is the source of truth):
  artifacts (`check:artifacts`), npm deps (`pnpm audit`), Cargo deps + Dockerfile/compose
  misconfiguration (Trivy fs), secrets (TruffleHog), code (CodeQL TS/JS + Rust) and workflows
  (zizmor).
- scripts/security/check.mjs — the one gate behind them: every finding goes to the job summary,
  high and critical ones fail the job. A false positive is dismissed in code scanning, an npm
  advisory without a fix is accepted in `auditConfig` (`pnpm-workspace.yaml`) with its reason.
- third_party_images.yml — weekly Trivy scan of the images we run but do not build.
- .github/actions/scan-image — Trivy over the OS packages of an image, called inside the job
  that built it. Fails when a high or critical finding has a fixed package; a release only
  reports. **No workflow builds an image just to scan it**, so a pull request builds each
  image at most once.

### Monitoring
- monitoring.yml — production health and TLS checks every 15 minutes (also on push and workflow_dispatch); the staff Telegram group gets one message when an outage starts and one when it ends.
- monitoring_dependencies.yml — dependency updates every six hours.
- monitoring_reusable.yml — monitoring orchestration reusable workflow.
- monitoring_health_reusable.yml / monitoring_dependency_reusable.yml / monitoring_ssl_reusable.yml — smaller reusable monitoring blocks.

## Structure Summary
- **A check ends green or red, never skipped.** An app's entry workflow has one job whose `mode`
  follows the event, not a job per mode. A job with nothing to do runs and passes (`Mutate
  nothing`, `Desktop Native Build (not affected)`). A hand-run-only or schedule-only job gets a
  workflow of its own. Release and hand-run pipelines may still skip a job on purpose.
- Entry workflows: admin.yml, api.yml, notifications_service.yml, postgres_image.yml, pr_scope.yml, desktop.yml, docs.yml, support_chat.yml, mobile.yml, player.yml, ui_react.yml, web_player.yml, web_artists.yml, security.yml, third_party_images.yml, mobile_eas.yml, ui_react_screenshots.yml, monitoring.yml, monitoring_dependencies.yml, release.yml, release_publish.yml, release_images.yml, deploy.yml.
- Reusable workflows: all *_reusable.yml files at the top level of .github/workflows.
- Note: GitHub Actions requires local reusable workflows referenced via uses: $/.github/workflows/... to be stored at the top level of .github/workflows.

## Published images

The app services pull from GHCR rather than building
on the VPS. The develop-branch reference for each:

| Service | Image | Built by |
|---|---|---|
| api | `ghcr.io/lordpluha/bitrate/api:develop` | api.yml |
| notifications-service (k8s only) | `ghcr.io/lordpluha/bitrate/notifications-service:develop` | notifications_service.yml |
| web-player | `ghcr.io/lordpluha/bitrate/web-player:develop` | web_player.yml |
| web-artists | `ghcr.io/lordpluha/bitrate/web-artists:develop` | web_artists.yml |
| admin | `ghcr.io/lordpluha/bitrate/admin:develop` | admin.yml |
| docs | `ghcr.io/lordpluha/bitrate/docs:develop` | docs.yml |
| support-chat | `ghcr.io/lordpluha/bitrate/support-chat:develop` | support_chat.yml |
| storybook | `ghcr.io/lordpluha/bitrate/storybook:develop` | storybook.yml |

The database is the one infrastructure image of our own: `ghcr.io/lordpluha/bitrate/postgres`
under a fixed `16-pgvector<version>` tag, built by postgres_image.yml and not by a release, so
a deploy only restarts the database when that tag is bumped (ADR-0080).

Nothing else is published as an image. mobile-web is built and smoke-tested locally in
mobile.yml but not pushed; build caches live under `cache/<app>:buildcache` and only develop
and release builds write them, so a pull request leaves nothing behind in GHCR.

Each also gets an immutable `:develop-<sha>` tag. A release build publishes three:
`:master` (moving), `:<sha>` (immutable) and `:v<x.y.z>` (immutable — the rollback handle). The
repository name comes from `github.event.repository.name`, so a fork publishes under its own path.

| Tag | Mutability | Use |
|---|---|---|
| `:develop` | moves | latest develop build |
| `:develop-<sha>` | immutable | pinning a develop artefact |
| `:master` | moves | convenience pointer at the last release; **never** a rollback target |
| `:<sha>` | immutable | tracing an image back to a commit |
| `:v<x.y.z>` | immutable | what `IMAGE_TAG` is pinned to; the rollback handle |

### Build-time configuration is permanent

`next build` inlines every `NEXT_PUBLIC_*` value into the client bundle, so the web-player
and web-artists images are only as correct as the build args their reusable workflow passes.
Those live in one `env:` block per reusable workflow (`BUILD_*`), default to the real
production origins, and accept a `vars.*` override for forks and staging. Changing them
requires rebuilding the image — a server-side environment variable cannot correct a value
that is already in the bundle.

The same is true of admin, one prefix further removed: Vite exposes only `VITE_*` and Angular's
esbuild `define` only substitutes the names `angular.json` lists. **One** deployment variable,
`vars.NEXT_PUBLIC_API_URL`, feeds all three; the per-app build-arg name is where it is mapped.

| App | Build arg | Set in |
|---|---|---|
| web-player | `NEXT_PUBLIC_API_URL` | web_player_reusable.yml |
| web-artists | `VITE_API_URL` | web_artists_reusable.yml |
| admin | `NG_APP_API_URL` | admin_reusable.yml |

web-artists also links into the player, so it bakes the player origin as `VITE_PLAYER_URL`, fed
by `vars.NEXT_PUBLIC_SITE_URL` (default `https://bitrate.me`), the variable web-player builds
`NEXT_PUBLIC_SITE_URL` from.

The support assistant chat is a build-time switch too. **One** repository variable,
`vars.SUPPORT_CHAT_ENABLED` (default `false`), becomes `NEXT_PUBLIC_SUPPORT_CHAT_ENABLED` in
web-player and `VITE_SUPPORT_CHAT_ENABLED` in web-artists. To turn the chat on or off, set it and
rebuild both images through a release; the API also needs `ANTHROPIC_API_KEY` for the chat to
answer instead of handing every conversation to an operator. The chat itself is a separate image,
support-chat (ADR-0091); `vars.SUPPORT_CHAT_URL` (default `https://support.bitrate.me`) is where
both apps load it from.

The image scan runs on exactly the image these build args produced, in the same job, so there is
no second mapping to keep in sync.

api, docs, support-chat, and storybook take no environment-specific build args and are the same image in
every environment.
