---
sidebar_position: 2
---

# Deployment

Deploying Bitrate to a single Linux server.

Production has run on single-node k3s since 2026-12-01
([ADR-0081](../architecture/0081-single-node-k3s-production.md), manifests in `infra/k8s/`). The
`DEPLOY_RUNTIME` variable of the `production` environment selects the path: it is set to `k8s`;
unset, it means `compose`. The Compose stack described below remains the rollback path, see
[Kubernetes (k3s) cutover](#kubernetes-k3s-cutover). Earlier revisions of this page also described Elastic Beanstalk, Cloud Run and Azure
Container Instances; none of them had configuration in the repository, so they were removed.

## What you are deploying

`infra/docker-compose.prod.yaml` runs the application containers behind one nginx, the only one that
publishes ports:

| Container | Role | Host it serves |
|---|---|---|
| `nginx` | TLS termination and routing | all of them — 80, 443 |
| `web-player` | Next.js, port 3001 | the apex, and `www` by redirect |
| `web-artists` | TanStack Start, port 3002 | `artists.` |
| `admin` | Angular admin panel; calls `/api/v1/admin/` on its own origin, which nginx forwards to `admin-api` | `admin.` (through the Cloudflare tunnel only) |
| `api` | NestJS, port 3000 | `api.` |
| `admin-api` | The `api` image running `main.admin.js`, port 3007 | — (reached through `admin.`) |
| `worker` | The `api` image running the audio-transcode consumer (`main.worker.js`); no HTTP port | — |
| `docs` | Docusaurus build on nginx, port 8080 | `docs.` |
| `storybook` | Storybook build on nginx, port 8080 | `ui.` |
| `postgres` | PostgreSQL 16 with pgvector | — |
| `redis` | Redis 7 | — |
| `qdrant` | Vector database | — |
| `seaweedfs` | Object store kept as the rollback copy; production audio lives in Cloudflare R2 since v3.0.0 ([ADR-0072](../architecture/0072-cloudflare-r2-production-storage-and-backups.md)) | — |
| `backup` | Scheduled Postgres and audio backups, weekly restore check | — |
| `cloudflared` | Cloudflare tunnel; the only way in to `admin.` | — |

One host, one application; there are no path routes between them. Both frontends request their
build output from `/_next/`, so serving them under paths on a single host made the portal's assets
resolve against the player.

```mermaid
flowchart LR
    visitor([Visitor])
    visitor --> nginx

    subgraph vps["One VPS — nginx is the only container that publishes a port"]
        nginx["nginx<br/>80, 443"]

        nginx -->|"bitrate.me<br/>www redirects here"| player["web-player<br/>3001"]
        nginx -->|"artists.bitrate.me"| artists["web-artists<br/>3002"]
        nginx -->|"api.bitrate.me"| api["api<br/>3000"]
        nginx -->|"docs.bitrate.me"| docs["docs<br/>8080"]
        nginx -->|"ui.bitrate.me"| storybook["storybook<br/>8080"]
        nginx -->|"support.bitrate.me"| supportchat["support-chat<br/>8080"]

        api --- postgres[("postgres")]
        api --- redis[("redis")]
    end

    player -.->|"browser calls api.bitrate.me directly"| nginx
    artists -.-> nginx
```

The dotted edges are the part that catches people out: a page served from the apex does not reach
the API through its own origin. The browser calls `api.bitrate.me`, which is why that origin is
compiled into the frontend bundles and why CORS has to allow it.

Only nginx publishes ports. Postgres and Redis are reachable only inside the Docker network —
do not add a `ports:` mapping to them.

## Sizing

`api`, `web-player` and `web-artists` are capped at 512 MB each, `docs` and `storybook` at 128 MB, so the stack idles at roughly 3 GB
including Postgres, Redis, nginx, and the OS. **8 GB is the practical floor**, because the
production compose builds images on the server and two parallel Next.js builds can ask for more
than the idle stack leaves free.

Audio transcoding (ffmpeg, via the BullMQ consumer in `apps/api`) is the only CPU-heavy work.
Four cores is comfortable for a small deployment.

That work runs in the `worker` service: the `api` image with its command overridden to
`node apps/api/dist/src/main.worker.js`, sharing the `api` environment through one YAML anchor so
the two cannot drift. It has a 1 GB limit (512 MB reserved), a 300 s `stop_grace_period` so a
running transcode finishes on a redeploy, and its own `worker_tmp` volume for scratch files. It
mounts no `api_storage`, because audio lives in the object store, and it has its own liveness
healthcheck on an internal port (9101). Killing either container does not affect the other.

Both processes read and write audio in the object store, so a worker that comes up consumes the
same masters the API wrote. The API still consumes the queue itself, as
`AUDIO_PROCESSING_WORKER_ENABLED` defaults to `true` on `api`; once the worker is verified, set the
`production` environment variable `AUDIO_PROCESSING_WORKER_ENABLED=false` and redeploy so only the
worker consumes. The ordered steps, verification and rollback are in the
[worker rollout runbook](./worker-rollout-runbook.md). Read its logs with
`task prod:worker:logs`. In the dev stack the worker starts with `task dev:up`, and
`task worker:logs` tails it.

## Prerequisites

- Docker Engine with the Compose plugin
- [`task`](https://taskfile.dev/installation/) — the only supported interface to the Docker and
  database workflows in this repository
- A domain pointing at the server's IP

Node and pnpm are **not** needed on the host; everything is built inside containers.

## 1. Harden the server

Before anything else:

```bash
# key-only SSH
sudo sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo systemctl reload ssh

# only SSH and the web ports
sudo ufw allow OpenSSH && sudo ufw allow 80,443/tcp && sudo ufw enable

sudo apt install -y fail2ban unattended-upgrades
```

Run the stack as a non-root user in the `docker` group, not as root.

### Swap

Images are built in CI, not here — swap matters for the running stack, not for a build. On
an 8 GB machine that can exhaust memory mid-build:

```bash
sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 2. Clone and configure

```bash
git clone https://github.com/Lordpluha/bitrate.git
cd bitrate
```

There is no template to copy: the repository ships no root `.env` and no root example. The
server's `$HOME/bitrate/.env` is written by the deploy workflow from GitHub environment
secrets and variables (mode 600) — see the next section. Nothing about production
configuration is edited in a checkout.

Use `task` rather than calling `docker compose` by hand. Compose looks for its env file beside
the compose file, so a bare `docker compose -f infra/docker-compose.prod.yaml` would read
`infra/.env`, find nothing, and fail on `DOMAIN`. `task prod:*` passes `--env-file .env`
explicitly so the rendered root file is the one that is read — which is exactly why
`prod:deploy` must be run from `$HOME/bitrate`.

Note the asymmetry: `dev:*` and `infra:*` pass **no** `--env-file`, because every variable in
`docker-compose.dev.yaml` has a `:-default` and that stack must work on a clean checkout. Only `prod:*` needs the file, and only on the server. See
[Environment variables](../guides/environment.md).

### Where production configuration actually lives

The server's `.env` is a rendered artifact, not the source. The deploy workflow writes it from
GitHub, so editing it by hand on the server works only until the next deploy overwrites it.

| Kind | Stored as | Holds |
|---|---|---|
| Secret | **environment** secret | `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`, `DATABASE_URL`, `SMTP_USER`, `SMTP_PASS`, both OAuth client secrets, `METRICS_TOKEN`, `GRAFANA_ADMIN_PASSWORD`, `GRAFANA_TUNNEL_TOKEN`, `LOGS_S3_ACCESS_KEY`, `LOGS_S3_SECRET_KEY` (monitoring, ADR-0082), `SENTRY_DSN`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` (object store: SeaweedFS per ADR-0050, or the R2 application token per ADR-0072), `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY`, `RESTIC_PASSWORD` (off-site backups, ADR-0072), `DEPLOY_SSH_KEY` |
| Configuration | **environment** variable | hosts, ports, token lifetimes, cookie names, `S3_BUCKET` (optional), `S3_ENDPOINT` and `S3_REGION` (optional; unset keeps the in-stack SeaweedFS, set to the R2 endpoint and `auto` for Cloudflare R2), `BACKUP_S3_ENDPOINT` and `BACKUP_S3_BUCKET` (backups; bucket defaults to `bitrate-backups`), `AUDIO_PROCESSING_WORKER_ENABLED` (optional, `true` or `false`; unset means `true`, see the [worker rollout runbook](./worker-rollout-runbook.md)), `RECOMMENDATIONS_ENGINE` (optional, `genre` or `co-listening`; unset means `genre`, see the [recommendations rollout runbook](./recommendations-rollout-runbook.md)), `GENRE_DETECTION_ENABLED` (optional, `true` or `false`; unset means `false`, see [genre suggestions](../specs/genre-suggestions.md)), both OAuth client ids, `DEPLOY_HOST`, `DEPLOY_USER` |

`NEXT_PUBLIC_*` belong in the variable column on purpose: they are compiled into a client bundle
that any visitor can read, so storing them as secrets protects nothing and only makes them harder
to change.

Both live on the **`production` environment**, not at repository scope, because the same names hold
different values per deployment target. Adding `staging` is then a second environment plus a caller
that passes its name — the reusable workflow itself does not change.

A leftover repository-scoped copy is not an error, which is precisely what makes it dangerous: an
environment-bound job reads repository scope too, and environment only wins on a name collision. The
stale copy would quietly apply to every environment that has not defined its own value. Delete it
rather than leaving it.

The caller passes `secrets: inherit` rather than mapping each secret. It has no choice: GitHub does
not allow `environment:` on a job that calls a reusable workflow, so an explicit
`${{ secrets.X }}` mapping there would be evaluated outside the environment and pass empty strings —
a deploy that succeeds while starting the API with a blank signing key. The cost of `inherit` is
real: every repository secret becomes visible to the called workflow.

One seam to know about. `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL` and `API_URL` are also read by
the image-build workflows, which have no environment and therefore fall back to the production
values hardcoded in them. Production is unaffected — the fallbacks match — but the image side is a
separate axis from the server's `.env`, and changing the environment variable will not change a
published bundle.

```mermaid
flowchart TD
    subgraph env["GitHub — environment: production"]
        secrets["Secrets<br/>DATABASE_URL, JWT_SECRET,<br/>passwords, SMTP, deploy key"]
        vars["Variables<br/>hosts, ports, lifetimes,<br/>cookie names, NEXT_PUBLIC_*"]
    end

    subgraph buildtime["Build time — frozen into the image"]
        wf["image workflow<br/>build args"]
        image["image in GHCR"]
    end

    subgraph runtime["Run time — read when the container starts"]
        dotenv[".env on the server<br/>a rendered artifact"]
        container["running container"]
    end

    secrets --> dotenv
    vars --> dotenv
    dotenv --> container
    wf --> image
    image --> container

    fallback["production values hardcoded<br/>in the workflow"] --> wf
    vars -. "not visible here —<br/>the image job has no environment" .-> wf

    style fallback stroke-dasharray: 4 4
```

Read the dotted edge as the rule it is: **changing a variable changes the server's next `.env`, not
any image that has already been built.** A frontend's API origin is decided by the workflow's build
args and frozen when the image is made; no amount of editing configuration afterwards moves it. The
only way to change it is to rebuild.

The same asymmetry explains why editing `.env` on the server looks like it works and then quietly
stops working: the next deploy overwrites the file from GitHub.

Upload values with `gh` one at a time, piping each on **stdin** rather than passing it as an
argument — an argument is visible to anyone who can run `ps`:

```bash
printf '%s' "$VALUE" | gh secret set JWT_SECRET --env production
printf '%s' "$VALUE" | gh variable set WEB_HOST --env production
```

The environment must exist first, and its required reviewer has to be added by hand — `gh` can
create neither. Re-read the environment afterwards (`gh secret list --env production`,
`gh variable list --env production`) and check every name the deploy expects is there: a missing
required value aborts the next deploy loudly, but a missing optional one just reverts to a schema
default without saying so.

A compose `--env-file` is not a shell file: compose interpolates `${...}` inside it and treats
` #` as the start of a comment, so a password containing `$` or ` #` is corrupted rather than
rejected. The deploy's preflight fails by name on those characters — regenerate the credential
without them rather than trying to escape it.

The API validates its environment at startup with Zod (`apps/api/env.schema.ts`) and refuses to
boot with a message naming what is missing — so start the stack and read the error rather than
guessing.

Four values need attention:

```bash
# Generate, do not invent
JWT_SECRET=$(openssl rand -base64 48)

# The API sits behind exactly one proxy hop (nginx). Leaving this at 0 makes rate limiting
# and audit logs see nginx's address for every request, which disables brute-force protection.
TRUST_PROXY_HOPS=1

# Must match the certificate issued below, or nginx will not start
DOMAIN=example.com

# Validated as URLs
WEB_HOST=https://example.com
USER_WEB_HOST=https://example.com
ARTIST_WEB_HOST=https://example.com/artists
API_BASE_URL=https://example.com/api
```

`OAUTH_*`, `SMTP_*`, `SENTRY_DSN`, and `METRICS_TOKEN` are optional — the API starts without
them. `EMAIL_FROM` becomes required as soon as `SMTP_HOST` is set.

## 3. Issue the TLS certificate

nginx serves the ACME challenge from `infra/nginx/certbot-webroot`, so the first certificate is
issued before nginx has a certificate to start with. Use standalone mode once, then webroot for
renewals:

```bash
sudo apt install -y certbot
sudo certbot certonly --standalone -d example.com -d www.example.com \
  -d artists.example.com -d api.example.com -d docs.example.com -d ui.example.com \
  -d support.example.com \
  --agree-tos -m you@example.com
```

Every name the template declares a server block for. A certificate that omits one means nginx
cannot present a valid certificate for that host.

If the domain sits behind a proxy such as Cloudflare, set these names to DNS-only first. A proxied
name terminates TLS at the edge under the proxy's own certificate, so the origin's never reaches
the visitor and the HTTP-01 challenge is answered by whatever the proxy decides to forward.

Once the certificate exists, a public host can be switched to Cloudflare's proxy (orange cloud).
nginx restores the visitor's address from `CF-Connecting-IP`, trusted only from Cloudflare's own
ranges (`infra/nginx/snippets/cloudflare-real-ip.conf`); without that the per-address rate
limits would put every visitor behind one Cloudflare edge into a single bucket. With the proxy on,
set SSL/TLS to **Full (strict)**, because Flexible sends plain HTTP, which nginx redirects back to
HTTPS in a loop. Keep Bot Fight Mode off for `api.<domain>`: its JavaScript challenge breaks the
mobile and desktop apps' API calls. If Cloudflare changes its ranges, update the snippet.

The operator panel is not on that list on purpose. `admin.<domain>` is served only through the
Cloudflare tunnel (the `cloudflared` service), so Cloudflare Access sits in front of the panel
and of `admin-api`. In the Zero Trust dashboard the tunnel's public hostname `admin.<domain>`
must point at `http://nginx:8081`: an internal nginx listener that is not published on the
host, so it has no certificate and cannot be reached from outside. Pointing the hostname at
`admin:3005` skips nginx. The SPA still loads, but every `/api/v1/admin/*` call reaches the static
server, which answers 405. Monitoring and the post-deploy check reach `admin-api` through Access
with a service token stored in the `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` repository
secrets.

The portal needs a separate host rather than a path under the main domain because neither Next.js
app sets `basePath` — both request their build output from `/_next/…`, so under path routing the
portal's assets resolve against the web player, which does not have them.

Certificates land in `/etc/letsencrypt/live/<domain>/`, which the nginx container mounts
read-only. Renewal runs from certbot's own systemd timer; point it at the webroot so it does not
need to stop nginx:

```bash
sudo certbot certonly --webroot -w /path/to/bitrate/infra/nginx/certbot-webroot -d example.com
```

Renewal must use webroot, not standalone: nginx holds port 80, so a standalone renewal cannot
bind it. nginx also caches the certificate at startup and has to be told to re-read it, so the
renewal and the reload belong in one script:

```sh
#!/bin/sh
set -e
docker run --rm \
  -v /etc/letsencrypt:/etc/letsencrypt \
  -v /var/lib/letsencrypt:/var/lib/letsencrypt \
  -v "$HOME/bitrate/infra/nginx/certbot-webroot:/var/www/certbot" \
  certbot/certbot renew --webroot -w /var/www/certbot --quiet
docker exec bitrate-nginx-prod nginx -s reload 2>/dev/null || true
```

Run it weekly from the deploying user's crontab — Docker group membership is enough, no root
required. Verify the whole path with `--dry-run` before trusting it.

## 4. First deploy

```bash
task prod:deploy
```

That pulls the images CI publishes and starts them. Build on the server only when you need
something CI has not published yet:

```bash
task prod:build
```

If the build is killed for memory, build one package at a time:

```bash
COMPOSE_PARALLEL_LIMIT=1 docker compose --env-file .env -f infra/docker-compose.prod.yaml build
```

Compose v2 has no `--parallel` flag — that was v1. And `--env-file` is not optional here for the
reason given two sections above.

Then apply migrations and seed:

```bash
task prod:migrate
```

There is no production seed. The seed script runs through `ts-node` and generates its content
with `@faker-js/faker`, both devDependencies that the production image deliberately omits — and
filling a live catalogue with generated artists is not something to do by accident. A production
database starts empty.

Not `task db:migrate` — that targets the dev stack and runs `prisma migrate dev`, which
generates migrations, wants a shadow database, and can reset the data it is pointed at.
`prod:migrate` runs `migrate deploy` against the production stack.

## 5. Verify

```bash
task prod:logs                     # all services
curl -f https://example.com/health # nginx
curl -f https://api.example.com/api/v1/health/ready
```

If nginx exits immediately, the usual causes are a `DOMAIN` that does not match the issued
certificate, or a missing certificate at `/etc/letsencrypt/live/<DOMAIN>/`.

## 6. Backups

Off-site backups to Cloudflare R2 ([ADR-0072](../architecture/0072-cloudflare-r2-production-storage-and-backups.md)),
run by the `backup` service of `infra/docker-compose.prod.yaml`:

| What | When (UTC) | Where |
|---|---|---|
| PostgreSQL (`pg_dump`, encrypted restic repository) | every 6 h, and once when the service starts | `bitrate-backups/postgres` |
| Audio bucket (`rclone sync`; removed objects kept 30 days) | daily 03:45 | `bitrate-backups/audio` |
| Restore check (latest dump into a throwaway Postgres) | Sundays 05:30 | — |

**Enable it** — the service starts only when every setting below exists on the `production`
environment; a partial set fails the deploy preflight, none at all deploys with a warning:

1. Cloudflare → R2: create the private bucket `bitrate-backups`, and an API token with *Object
   Read & Write* on that bucket only. The application never receives this token.
2. Generate the repository password: `openssl rand -base64 32`. **Store it in a password manager
   first** — without it no database backup can be read.
3. Variables `BACKUP_S3_ENDPOINT` (`https://<account>.r2.cloudflarestorage.com`) and optionally
   `BACKUP_S3_BUCKET`; secrets `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY`, `RESTIC_PASSWORD`.
4. Redeploy. On the server, `docker logs bitrate-backup-prod` shows each run; the container turns
   `unhealthy` when the last good database backup is older than 7 hours.

Restore procedures (database and audio): [infra/k8s/backup/README.md](https://github.com/Lordpluha/bitrate/blob/develop/infra/k8s/backup/README.md);
on the compose stack run the same commands against `bitrate-postgres-prod` with `docker exec`.

Production audio lives in Cloudflare R2 since v3.0.0; the in-stack SeaweedFS is the rollback
copy, which the service also backs up. A snapshot of a volume with a running Postgres is not a consistent backup, so volume
snapshots are a second line of defence, not a substitute.

### Object storage cutover to R2

> Done for production in v3.0.0 (2026-11-30). SeaweedFS stays in `docker-compose.prod.yaml` only as
> the rollback target until a later release removes it. The steps below are kept as the record and
> for rebuilding a server.

Moves production audio from SeaweedFS to R2 (ADR-0072). Production keeps serving from SeaweedFS
until the last step; the only downtime is between `final` and the redeploy (minutes).

1. **Prove R2 works with the API first.** From a workstation, with an R2 token for a scratch
   bucket: `S3_INT_ENDPOINT=<endpoint> S3_INT_REGION=auto S3_INT_BUCKET=<bucket> S3_INT_ACCESS_KEY=… S3_INT_SECRET_KEY=…
   pnpm --filter @bitrate/api run test:int -- s3.service` must pass all cases.
2. Create the bucket `bitrate-audio` and an API token with *Object Read & Write* on it only.
3. On the server, from `~/bitrate`, with the token in the shell only:
   ```bash
   export R2_ENDPOINT=https://<account>.r2.cloudflarestorage.com R2_BUCKET=bitrate-audio
   export R2_ACCESS_KEY=… R2_SECRET_KEY=…
   bash infra/storage-cutover.sh copy     # bulk copy while production runs; repeatable
   bash infra/storage-cutover.sh verify   # optional: every object present?
   bash infra/storage-cutover.sh final    # stops api/worker/admin-api, copies the rest, verifies
   ```
4. In GitHub → Settings → Environments → `production`: variables `S3_ENDPOINT` (the R2 endpoint),
   `S3_REGION=auto`, `S3_BUCKET=bitrate-audio`; secrets `S3_ACCESS_KEY` / `S3_SECRET_KEY` = the R2
   token. Then run **[platform] Deploy Production** with mode `redeploy` for the deployed tag.
5. Check playback and an upload. SeaweedFS keeps its data; a later release removes it.

**Rollback:** `bash infra/storage-cutover.sh rollback` copies anything written to R2 since the
switch back into SeaweedFS; then unset `S3_ENDPOINT` / `S3_REGION`, restore the previous
`S3_ACCESS_KEY` / `S3_SECRET_KEY`, and redeploy.

### One-off: copy the retired `api_storage` volume into the bucket

The API no longer writes to, or serves from, a local storage directory: every upload and every
seeded file is an object in the bucket (Cloudflare R2 in production, SeaweedFS locally; ADR-0050, ADR-0072), and public images are streamed back through the API at the
same `/static/<folder>/<file>` URLs (ADR-0050). The `api_storage` volume is gone from
`infra/docker-compose.prod.yaml`. Anything still inside it has to be copied into the bucket
**before** the deploy that removes it, because the old container is the last place it is mounted.

Production reportedly holds users and empty playlists but no tracks, so the volume may well be
empty, in which case there is nothing to do beyond the first command. Run these on the server,
from `$HOME/bitrate`, with the old stack still up. Nothing here touches the database.

1. Count what is there. Placeholder `.gitkeep` files do not count.

   ```bash
   docker compose --env-file .env -f infra/docker-compose.prod.yaml exec -T api \
     sh -c 'find /app/storage -type f ! -name .gitkeep | wc -l; du -sh /app/storage'
   ```

   `0` means stop here and deploy.

2. Copy it. A throwaway AWS CLI container reads the volume read-only and writes through the
   compose network, using the same `S3_*` values the API uses. Public images map to their own
   path (`/app/storage/public/users/avatars/x.png` becomes `users/avatars/x.png`, which is the
   key behind `/static/users/avatars/x.png`); legacy local masters map to `masters/<file>`.

   ```bash
   set -a; . ./.env; set +a
   VOLUME="$(docker volume ls -q | grep 'api_storage$')"
   NETWORK="$(docker network ls -q --filter name=bitrate-network)"
   run_s3() {
     docker run --rm --network "$NETWORK" -v "$VOLUME":/data:ro \
       -e AWS_ACCESS_KEY_ID="$S3_ACCESS_KEY" -e AWS_SECRET_ACCESS_KEY="$S3_SECRET_KEY" \
       -e AWS_DEFAULT_REGION="${S3_REGION:-us-east-1}" \
       amazon/aws-cli --endpoint-url http://seaweedfs:8333 "$@"
   }
   run_s3 s3 sync /data/public "s3://${S3_BUCKET:-bitrate-audio}/" --exclude '*/.gitkeep'
   run_s3 s3 sync /data/private/tracks "s3://${S3_BUCKET:-bitrate-audio}/masters/" --exclude '.gitkeep'
   ```

3. Verify the counts match step 1, and spot-check a checksum (for a non-multipart object the
   S3 ETag is its MD5):

   ```bash
   run_s3 s3 ls "s3://${S3_BUCKET:-bitrate-audio}/" --recursive --summarize | tail -n 2
   md5sum "$(docker volume inspect "$VOLUME" -f '{{ .Mountpoint }}')"/public/users/avatars/<file>
   run_s3 s3api head-object --bucket "${S3_BUCKET:-bitrate-audio}" --key users/avatars/<file> \
     --query ETag
   ```

   The object count in the bucket is the copied files plus whatever the API already stored
   there, so compare against a listing taken before the copy rather than expecting an exact
   match.

4. Deploy. A track whose master was copied from `private/tracks` has no CMAF renditions in the
   bucket; run the reprocess operation for it from the admin panel after the deploy.

## 7. Releasing

A release is one pull request. Changesets accumulate on `develop`; a workflow cuts them onto a
short-lived release branch and opens that branch as a pull request into `master`; **your merge of
that pull request is what triggers everything else.** A merge performed on github.com is
authenticated as the person who clicked it, so the push to `master` it produces raises a push event
and starts the builds. Nothing in the chain needs a personal access token or a GitHub App.

### The short version

Once the one-time setup below is done, a release is six steps. Everything after this section
explains *why* each of them is shaped the way it is; you do not need to re-read it every time.

```bash
# 1. Cut the release. Derives the version from the changesets, opens the pull request.
gh workflow run release.yml --ref develop -f dry_run=false

# 2. Watch it. Ends with the derived version and the pull request URL.
gh run watch "$(gh run list --workflow=release.yml --limit 1 \
  --json databaseId --jq '.[0].databaseId')"

# 3. Read the release pull request, then approve and merge it.
#    The bot is its author, so your approval counts — no --admin needed here.
#    WAIT for the checks first — see the warning below.
gh pr checks <n> --watch
gh pr diff <n> && gh pr review <n> --approve && gh pr merge <n> --merge

# 4. The merge starts the publish run on its own: tag, GitHub Release, five images, deploy.
gh run watch "$(gh run list --workflow=release_publish.yml --limit 1 \
  --json databaseId --jq '.[0].databaseId')"

# 5. Approve the deploy when the run reaches the production environment.
gh run view <run id> --web        # Review deployments -> Approve

# 6. Merge the back-merge pull request the publish run opens into develop.
gh pr merge <n> --merge
```

:::warning[Do not merge before the checks report]
`gh pr checks` immediately after the cut reports only the two commit statuses the cut itself
posts — `bitrate/release-gates` and `bitrate/release-version`. The per-surface workflow runs
(`[api] Checks`, `[web-player] Checks`, the integration test) take another minute to register,
so a summary reading "Passed: 2, Failed: 0" means *two things have reported*, not *CI is green*.

Merging at that moment also deletes the head branch, which terminates every in-flight
`pull_request` run on it. Those runs then show as **failed with zero jobs** — they never
executed a step. That failure is an artefact of the merge, not a signal about the code, and it
destroys the evidence you would have wanted.

Use `--watch`, or read the same commit's runs on `develop`, which are unaffected by the merge.
:::

Then check the result yourself rather than trusting the run's own health job:

```bash
for u in https://bitrate.me https://artists.bitrate.me https://api.bitrate.me/api/v1/health \
         https://docs.bitrate.me https://ui.bitrate.me \
         https://support.bitrate.me/mfecp/manifest.json; do
  printf '%-44s %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' -L "$u")"
done
```

Step 6 is not optional. Until the back-merge lands, `develop` still holds the changesets this
release consumed and the previous product version, so the next cut would consume them a second time
and derive a version that collides with the tag you just published.

**Deploying without releasing** — a configuration or infrastructure fix that must reach `master`
outside a release — is a normal pull request into `master` followed by a manual redeploy. Merging it
needs `--admin`, because `master` requires one approving review and GitHub does not let you approve
your own pull request:

```bash
gh pr create --base master --head develop --title "fix(ci): ..." --fill-verbose
gh pr merge --merge --admin
gh workflow run deploy.yml --ref master -f mode=redeploy -f image-tag=<current version>
```

Passing `image-tag` explicitly matters: without it the deploy resolves the tag itself, and a
configuration fix is not a reason to move production onto a different build.

### One-time setup

Two things a workflow cannot do for itself, both requiring repository admin.

**Register the release checks as required on `master`.** The cut posts its results as commit
statuses, and branch protection matches required checks by *context name*. Until they are
registered, nothing stops a release pull request merging with a failed gate:

```bash
gh api -X PATCH repos/:owner/:repo/branches/master/protection/required_status_checks \
  -f 'checks[][context]=bitrate/release-gates' \
  -f 'checks[][context]=bitrate/release-version'
```

Send the branch's existing contexts along with the two new ones — the endpoint replaces the list
rather than appending to it, so read it first with
`gh api repos/:owner/:repo/branches/master/protection/required_status_checks`. **The GitHub UI
cannot do this**: its picker only offers checks it has seen in the last seven days, and these have
never run. The API has no such restriction.

**Give the `production` environment a required reviewer.** `environment: production` in a workflow
blocks nothing by itself. Go to **Settings → Environments → production** and add one, or the deploy
runs unattended. Leave **Prevent self-review** unticked while one person maintains the repository —
ticking it means the person who starts a release cannot approve its deploy, and nobody else can.

**Allow release tags to deploy.** The `production` environment restricts which refs may deploy to
it. Out of the box that list is the `master` branch alone, which is enough for a normal release and
**not** enough for a rollback: `--ref v1.0.0` is refused before a single step runs, and the job
fails in about two seconds with an empty log, which reads like an infrastructure fault rather than
a policy decision. Add the tag pattern once:

```bash
gh api --method POST \
  repos/Lordpluha/bitrate/environments/production/deployment-branch-policies \
  -f name='v*' -f type=tag
```

**Configure commit signing on every machine that pushes.** `master` requires verified signatures.
The release commit is signed by GitHub, but the ordinary commits that reach `master` through a
release are signed by whoever wrote them — and an unsigned one blocks the merge:

```bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/<your key>.pub
git config --global commit.gpgsign true
gh auth refresh -h github.com -s admin:ssh_signing_key
gh ssh-key add ~/.ssh/<your key>.pub --type signing --title "commit signing"
```

The key must be registered as a **signing** key; GitHub keeps those separate from authentication
keys, and a key present only as the latter still verifies as unsigned. Point `user.signingkey` at a
file that exists — with `commit.gpgsign true` and a missing key, every commit fails outright.

Two things you should *not* do:

- **Do not tick "Require deployments to succeed before merging"** for `production` on `master`. The
  deploy runs *after* the release pull request merges, so the pull request would wait forever on a
  deployment only its own merge can start.
- **Do not add a branch protection rule for `release/*`.** One with "Allow deletions" unchecked
  makes release branches undeletable, so every finished release leaves permanent litter and the
  cut's "this branch already exists" guard starts blocking re-cuts.

### The shape

```mermaid
sequenceDiagram
    autonumber
    actor dev as Developer
    participant cut as Cut Release PR workflow
    participant pr as Release PR into master
    participant pub as Publish and Ship workflow
    participant ghcr as GHCR
    actor rev as Reviewer
    participant vps as Production VPS

    dev->>cut: Run workflow (workflow_dispatch)
    cut->>cut: derive v1.4.0 from the pending changesets
    cut->>cut: create release/v1.4.0 from develop
    cut->>cut: merge master in (signed, server-side)
    cut->>cut: changeset version + product version into root package.json
    cut->>cut: one GitHub-SIGNED commit via createCommitOnBranch
    cut->>cut: gates — install, lint, check-types, build
    cut->>pr: open the pull request, post both commit statuses
    dev->>pr: review, approve, merge
    pr-->>pub: push event on master, authored by the human
    pub->>pub: create tag v1.4.0 + GitHub Release
    pub->>ghcr: build and push five images at :v1.4.0
    pub->>rev: production environment gate
    rev-->>pub: approve
    pub->>vps: render .env with IMAGE_TAG, sync infra/, pull, migrate, restart
    pub->>dev: open the back-merge PR, backmerge/v1.4.0 → develop
    dev->>dev: merge it, so develop carries the bumps again
```

### The release commit is signed, and that is not decoration

`master` and `develop` both have **Require signed commits** on. A commit made by `git commit` on a
CI runner is unsigned, and a pull request containing one is refused at the merge button with:

```text
Commits must have verified signatures.
```

So the cut never runs `git commit`. It creates the version commit through GitHub's GraphQL
`createCommitOnBranch` mutation and merges `master` in through `POST /repos/{owner}/{repo}/merges`,
both of which GitHub signs with its own key. You will see the release commit attributed to
`github-actions[bot]` with a green **Verified** badge.

The practical consequence for you: **all three merge strategies work.** Merge, squash and rebase are
equivalent here, and nothing downstream depends on which you pick.

### The branch is kept up to date for you

`master` has **Require branches to be up to date before merging** on, so a release branch that does
not contain `master`'s tip cannot merge. The cut merges `master` into the release branch as part of
cutting it, so a fresh cut is always mergeable. If `master` and `develop` have genuinely diverged
the cut fails loudly rather than guessing a resolution — reconcile them in their own pull request
and cut again.

One case is left to you, because it happens after the cut: if something lands on `master` while the
release pull request is open, GitHub shows **Update branch**. Clicking it is safe — GitHub creates
another signed merge commit — but it makes *you* the last pusher, and `require_last_push_approval`
then needs somebody else's approval. Unless a second reviewer is handy, the cleaner recovery is to
close the pull request, delete the release branch, land the `master` change into `develop`, and
re-cut.

### The version is derived, never typed

The release is tagged with the **product's semantic version** — `v1.4.0` — and that version follows
from what the release actually contains. The rule is one line: the product bumps by the **highest
bump type present among the workspaces this release versions**. Any `major` in the pending
changesets makes it a major release; otherwise any `minor` makes it a minor one; otherwise it is a
patch.

The cut workflow reads that from Changesets rather than from anyone's judgement:

```bash
pnpm exec changeset status --output status.json
jq -r '[.changesets[].releases[].type]
       | if index("major") then "major"
         elif index("minor") then "minor"
         elif index("patch") then "patch"
         else "none" end' status.json
```

You can run exactly that locally to see what the next release would be called, without starting one.

`.changesets[]` — the bumps a person actually **wrote** — and not `.releases[]`, which is Changesets'
resolved plan and also contains the patch bumps it generates for *dependents*. Deriving from the
resolved plan would let a change travel along a dependency edge and inflate the product version.

If it resolves to `none` — or there are no changesets — the run **fails**. It never falls through to
`patch`, because a patch release naming changes it does not contain is worse than no release.

The product version lives in the **root `package.json`**'s `version` field. The root package is
outside `pnpm-workspace.yaml`'s `apps/*` and `packages/*` globs, so Changesets never touches it and
cannot fight the release workflow over it.

### Package versions move independently

The product version is a separate axis from the per-workspace versions. Packages are **not**
versioned in lockstep: `.changeset/config.json` sets `fixed: []` and `linked: []`, so nothing is
forced to move with anything else.

Worked example — **you change only the UI kit** and write one `minor` changeset for
`@bitrate/ui-react`:

| Workspace | Before | After | Why |
|---|---|---|---|
| `@bitrate/ui-react` | 0.0.2 | **0.1.0** | the bump you wrote |
| `@bitrate/web-player` | 0.1.0 | **0.1.1** | it bundles `ui-react`, so its image genuinely changed |
| `@bitrate/web-artists` | 0.1.1 | **0.1.2** | same |
| `@bitrate/api` | 0.1.0 | 0.1.0 | depends on `converter`, `ncs-parser`, `contracts` — not on `ui-react` |
| `@bitrate/docs`, `mobile`, `desktop`, everything else | — | unchanged | no dependency edge |
| **product version** | 1.4.0 | **1.5.0** | minor, because the only *authored* bump was minor |
| **release tag** | | **`v1.5.0`** | |

Three things in that table are worth reading twice.

**The dependents' patch bump is not a leak, and it cannot be turned off.** Measured against this
repository's own `@changesets/cli` 2.31.0: `web-player` takes a patch whatever
`updateInternalDependencies` is set to, and the experimental
`updateInternalDependents` escape hatch does not suppress it either. It is also correct — `next build`
inlines `ui-react` into the web-player bundle, so the published image really is different, and a
version that stayed put would stop identifying what is deployed.

**The product version took a minor, not the dependents' patch.** It is derived from the authored
changeset only, so a change cannot inflate itself by propagating through the dependency graph.

**All five images are still rebuilt and published at `:v1.5.0`,** including `api` and `docs` whose
versions did not move. The production compose file pulls every service at one shared `${IMAGE_TAG}`,
so every service needs an image under that tag or `compose pull` fails. Image rebuilds and version
bumps are different questions.

### Listing releases

Because semver does not sort as text, **always use a version sort** when listing releases:

```bash
git tag -l 'v*' --sort=-v:refname | head   # correct: v1.10.0 before v1.9.0
gh release list --limit 10                 # correct
git tag -l 'v*' --sort=-refname            # wrong: plain lexicographic
```

### What gets checked, and when

Two independent layers, and neither needs a credential the repository does not already have.

**Before the pull request exists**, the cut workflow runs the repository's own gates on the release
branch and refuses to open a pull request if any of them fails. The diff is version bumps, `CHANGELOG.md` prose and
deleted changeset files, so the gates are chosen to match it:

| Runs | Skipped, and why |
|---|---|
| `pnpm install --frozen-lockfile`, re-run after the bump | Jest / Vitest / Playwright — no source file changed, so they would re-test what `develop`'s own CI already ran |
| `pnpm lint` — Biome also formats `package.json`, which changesets rewrites | `pnpm knip` — a version bump cannot create an unused export |
| `pnpm check-types` | `pnpm check:tokens` — no `.tsx` or `.css` changed |
| `pnpm build` — the same gate `lefthook` runs on every human push | the five Docker image builds — they run after the merge, and a failure there stops the release before production is touched |
| the version derivation itself — non-empty `releases[]`, a resolved bump, an empty `.changeset/`, and a new root version that is valid semver and strictly greater than the old one | |

The results are posted onto the release branch's head commit as two commit statuses:

| Context | Covers |
|---|---|
| `bitrate/release-version` | the derivation itself — an authored changeset set, a resolved bump, an emptied `.changeset/`, a workspace version that actually moved, a valid semver strictly greater than the old one, and a **verified signature** on the version commit |
| `bitrate/release-gates` | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm check-types`, `pnpm build` |

Register both as required checks once — see [One-time setup](#one-time-setup).

**These two are the whole automated gate on the release pull request.** The repository's normal
`pull_request` workflows — `api.yml`, `web_player.yml`, `ui_react.yml` and the rest — do **not** run
on it, because GitHub suppresses workflow runs for events raised by `GITHUB_TOKEN` and the workflow
is what opened the pull request.

That is a deliberate trade rather than an oversight. `master` requires an approving review, and
GitHub does not let you approve your own pull request — so if you opened the release pull request
yourself, you could not approve it, and every release would need an admin bypass. Letting the bot
open it keeps your approval valid. The suites that are skipped test source code, and a release diff
contains none: it is version fields, changelog prose and deleted changeset files over a tree whose
source is identical to `develop`'s tip, which `develop`'s own CI already tested.

If a particular release pull request really does need the full suite, **close it and reopen it by
hand**. The `reopened` event is authored by you, so the `pull_request` workflows fire retroactively
on the same pull request — no new branch, no force-push.

### Cut a release

```bash
# 1. Cut it. This creates the release branch, runs the gates and opens the pull request.
gh workflow run release.yml --ref develop -f dry_run=false

# 2. Watch it. The summary names the derived version and ends with the pull request URL.
gh run watch "$(gh run list --workflow=release.yml --limit 1 \
  --json databaseId --jq '.[0].databaseId')"
```

The summary says which version was derived and why — for example
`major bump from 126 authored changeset release(s): 0.0.0 -> 1.0.0`.

```bash
# 3. Read the diff — it IS the release manifest — then approve and merge.
gh pr list --base master --state open
gh pr diff <number>
gh pr checks <number> --watch     # bitrate/release-version + bitrate/release-gates
gh pr review <number> --approve
gh pr merge <number> --merge      # --squash and --rebase are equivalent here

# 4. The merge starts the publish run. Approve it at the production environment.
gh run list --workflow=release_publish.yml --limit 1
gh run view --web                 # then click Review deployments → Approve

# 5. Merge the back-merge PR so develop carries the version bumps again.
gh pr list --base develop --state open
gh pr merge <number> --merge
```

Step 3's approval is yours to give because the *bot* opened and pushed the pull request, not you.
That is the whole reason the workflow opens it.

Step 5 is not optional and it is the step most often forgotten. Until it lands, `develop` still
holds the changesets the release consumed *and* the old root version, so the next cut would consume
them a second time, derive the same version again, and collide with the tag that already exists. The
cut refuses to run while an open release pull request into `master` exists, but only the back-merge
actually fixes the drift.

The back-merge pull request's head is `backmerge/v<version>`, a branch the bot creates, rather than
`master` itself — otherwise `require_last_push_approval` on `develop` would ask *you* to approve
your own release merge.

### Dry run

```bash
gh workflow run release.yml --ref develop -f dry_run=true
```

Runs the whole cut — checkout, install, a **trial merge of `master`** so a divergence is still
caught, `changeset status`, the version derivation, `changeset version` and **every** gate — and
prints the derived version and the full diff to the run summary. It creates no branch, no commit, no
commit status and no pull request. Nothing is written to the repository, the registry or the server.

This is the cheapest way to answer "what would the next release be called, and is it breaking?"
before committing to one.

`release_images.yml` takes the same input and builds all five images without pushing any.
`release_publish.yml` has no dry run and needs none: it takes no inputs, and everything it does
follows from the merged tree that the cut's dry run already showed you.

A dry run cannot prove the deploy, because the deploy's failure modes live on the server.
`[platform] Deploy Production` in `health-only` mode is the closest equivalent and touches nothing.

### If the release PR ever needs full CI

The release pull request gets the two `bitrate/release-*` commit statuses and nothing else, because
the workflow opened it. If that ever stops being enough — a release that carries a source change,
say, or a policy that every pull request into `master` must run the full suite — the answer is a
GitHub App, as `changesets/changesets`, Immich and `twentyhq/twenty` all use. Its token authors the
`pull_request` event, so every `pull_request` workflow fires normally.

The same setup is what a *scheduled* release would need for a different reason: nobody would be
present to approve and merge.

**Do not set it up before you need it.** It adds a private key to store, scope and rotate, and the
close-and-reopen trick above already gets full CI on a one-off basis for free.

If and when it is needed:

1. **Create the App.** GitHub → *Settings* → *Developer settings* → *GitHub Apps* → *New GitHub
   App*. Name it something like `bitrate-release`. Any homepage URL. **Uncheck** *Webhook → Active*.
2. **Grant exactly two repository permissions**, everything else *No access*:
   - *Contents*: **Read and write** — push the release branch.
   - *Pull requests*: **Read and write** — open the release PR and the back-merge PR.
3. Under *Where can this GitHub App be installed*, choose **Only on this account**. Create it.
4. On the App's page, note the **Client ID**, then *Generate a private key* — a `.pem` downloads.
5. **Install App** → select **Only select repositories** → `bitrate`.
6. In the `bitrate` repository: *Settings* → *Secrets and variables* → *Actions*:
   - *Variables* → *New repository variable*: `RELEASE_APP_CLIENT_ID` = the Client ID.
   - *Secrets* → *New repository secret*: `RELEASE_APP_PRIVATE_KEY` = the **entire** contents of the
     `.pem`, including the `-----BEGIN` and `-----END` lines.

Wire it so the workflow *detects* it rather than assuming it: skip the token-minting step unless
`vars.RELEASE_APP_CLIENT_ID` is non-empty, and have every later step fall back to
`${{ steps.app-token.outputs.token || github.token }}`. **If nobody ever performs this setup,
nothing may break** — that is the same guard that would have caught the missing `RELEASE_TOKEN`
before it shipped.

### What the publish run does

Once the release PR is merged, the run on `master` reads the product version out of the merged
tree's root `package.json`, creates the annotated tag `v1.4.0`, publishes a GitHub Release whose
body is assembled from the changelog entries changesets just wrote, builds all five service images
and publishes each under `:master`, `:<sha>` and `:v1.4.0`, and then stops at the `production`
environment.

Only after the approval does it touch the server: it renders `~/bitrate/.env` — including
`IMAGE_TAG`, pinned to the version tag — from the environment's secrets and variables, copies
`infra/` and `Taskfile.yml` from the runner, pulls the images, migrates, and checks all three public
hosts.

All five images are always built, even when one workspace changed. That is required, not wasteful:
`infra/docker-compose.prod.yaml` pulls every service at one shared `${IMAGE_TAG}`, so a service that
skipped its build would have no image under the version tag and `compose pull` would fail on it.

It also opens the back-merge pull request, and does so as soon as the tag exists rather than waiting
for the deploy: the version bumps belong on `develop` whether or not production was approved.

A push to `master` that carries no release — a hotfix pushed directly, say — mints nothing, builds
nothing and deploys nothing. The publish run reads the root version, sees that `v<version>` already
exists as a tag, and stops. No workflow pattern-matches a commit subject to work this out. To ship
such a push anyway, run `[release] Release Images` and then `[platform] Deploy Production` with mode
`redeploy`.

The environment gate is not automatic — see [One-time setup](#one-time-setup).

### Deploying by hand

Independent of everything above, for when the workflow is unavailable:

```bash
git pull
task prod:deploy
```

`prod:deploy` pulls, migrates, then restarts — in that order and deliberately. Running migrations
after the restart meant the new code answered requests against the old schema for as long as the
migration took, which is the worst of the two windows: new code is precisely what needs the new
columns. Old code meeting an already-migrated schema is the safe direction, and it stays safe as
long as migrations are additive — expand first, contract in a later release, never both at once.

The migration runs in a throwaway container from the image just pulled, so it needs nothing running
but the database.

Production tracks `master`, not `develop`. CI builds every app image on a push to `develop` and on
every release, and pushes it to GHCR, so a deploy is a pull and a restart rather than a
twenty-minute build on the production box. `git pull` is still required for a manual deploy, and
from `master` or a version tag: the nginx templates, the compose file, and the Taskfile are read
from the checkout rather than from any image, so a checkout on the wrong ref deploys images built
from one commit with configuration from another. The workflow avoids that trap by copying those
files from the runner rather than asking the server to fetch — the server's unauthenticated `git`
access to GitHub is throttled intermittently, and a fetch that fails silently leaves exactly that
mismatch.

`prod:deploy` passes `--no-build` deliberately. Without it, compose quietly builds any service
whose image it cannot pull, and a deploy meant to take two minutes silently becomes the slow path.

The images are `ghcr.io/lordpluha/bitrate/<service>:${IMAGE_TAG}` for `api`, `web-player`,
`web-artists`, `docs`, and `storybook`, where `IMAGE_TAG` is the release's own tag and defaults
to `master` when unset. `NEXT_PUBLIC_*` values are baked in at build time, so an image built
against the wrong API origin cannot be corrected by editing `.env` — the workflow's build args are
the place to look.

## 8. Rolling back

Every release is named by one tag, and every service image of that release is published under it. A
rollback is a redeploy of an older tag — not a rebuild, and not a SHA hunt. The artefact that worked
is still in the registry, so picking "the one before this one" is reading a list.

Find the release you want back. **Use a version sort**: semantic versions do not order as text, and
plain `--sort=-refname` would put `v1.10.0` before `v1.9.0`.

```bash
git fetch --tags
git tag -l 'v*' --sort=-v:refname | head
gh release list --limit 10
```

Roll production back to it, from anywhere with `gh`:

```bash
gh workflow run deploy.yml \
  --ref v1.3.2 \
  -f mode=redeploy \
  -f image-tag=v1.3.2
```

Then approve the run at the `production` environment, exactly as for a normal deploy.

:::warning[This needs the tag policy from § One-time setup]

Deploying at a tag works only once `v*` is on the `production` environment's allowed-ref list.
Without it the job is refused by environment policy **before any step runs** — two seconds, no log,
no error message naming the cause. If that happens, either add the policy, or fall back to:

```bash
gh workflow run deploy.yml --ref master -f mode=redeploy -f image-tag=v1.3.2
```

That still pins every image to the release you named, because `IMAGE_TAG` comes from the input. What
it does not pin is `infra/`, the nginx templates and the Taskfile — those come from `master`. That is
usually harmless and occasionally the whole problem: when you are rolling back *because* `master` is
broken, it ships the broken half of the thing you are backing out of.

:::

`--ref` is the load-bearing part and does two jobs at once. It pins `IMAGE_TAG`, so every service
is pulled at that release's image; and it checks the workflow out **at that tag**, so `infra/`, the
nginx templates and the Taskfile that get pushed to the server are the ones that release shipped
with. Under the old SHA-based procedure those had to be restored by hand with a separate
`git checkout <sha> -- infra Taskfile.yml`, and forgetting it left old containers running behind
new routing. `-f image-tag=` is redundant when `--ref` is already the tag; pass it anyway so the
run's inputs say plainly what is being deployed.

`mode=redeploy` skips the wait for image builds, which is right here: the images already exist.
Rebuilding them would be worse than pointless — a rebuild resolves dependencies afresh and may not
reproduce the artefact that was known to work.

The deploy refuses any ref that is not `master` or a release tag reachable from `master`, so a typo
cannot deploy a side branch.

The deploy has a second trigger for the same thing: **pushing a version tag by hand starts both the
image build and the deploy for it**, so a rollback never depends on one mechanism having fired
correctly. (The release path's own tag is created with `GITHUB_TOKEN`, which raises no tag event —
that is why the release builds and deploys as jobs of one run instead.)

If the images for an older tag ever need rebuilding — they should not, but a registry can be
pruned — that is `release_images.yml`:

```bash
gh workflow run release_images.yml --ref v1.3.2 -f release-tag=v1.3.2
```

Pass `--ref` and `-f release-tag=` the same value. The workflow refuses to run if the tag does not
resolve to the commit it checked out, because building one tree and publishing it under another
release's version is the one mistake here that is invisible afterwards.

To deploy by hand on the server instead — when the workflow is unavailable — the compose variable
still works directly:

```bash
git -C ~/bitrate checkout v1.3.2
IMAGE_TAG=v1.3.2 task prod:deploy
```

`~/bitrate/.deployed-release` records which tag production is currently pulling, and
`~/bitrate/.deployed-commit` which commit its `infra/` came from.

Re-tagging the images locally instead does **not** work, however intuitive it looks. `prod:deploy`
runs `pull` before `up`, and the pull re-points a locally re-tagged name back at the registry's
version — quietly undoing the rollback and restarting the release you were trying to escape.

Do not roll back to `:master` or to a per-workspace changeset tag. `:master` moves with every
release, so it is never a rollback target — and `release_images.yml` deliberately does not republish
it, so rebuilding an old release cannot drag the pointer backwards either. `@bitrate/api@1.2.0`
names one workspace's version, and
the production compose file pulls all five services at one shared `IMAGE_TAG`, so a per-workspace
tag cannot describe a deployable stack.

Two things a rollback does not undo:

- **Migrations.** `migrate deploy` only moves forward. An older image against a newer schema works
  only if the migration was additive. Before rolling back across one, check what it did — a dropped
  column is not recoverable by redeploying the previous image.
- **The database's contents.** There is no backup to restore from (§ 6), so data the bad release
  wrote stays written.

The durable fix is the next release, not the rollback: merge the revert into `develop` with a
changeset, cut a release from it, and let the normal path run, so the registry, the tags and the
server agree again. The revert's changeset is what decides whether that release is `v1.4.1` or
something larger — the version follows the change, as it does for every other release.

## Outbound SMTP is blocked on standard ports

Most hosting providers block outbound 25, 465, and 587 to limit spam, and they do it silently —
the connection times out rather than being refused, so a mail failure looks like a hang. Verified
on netcup: 25, 465, and 587 all time out while **2465 and 2587 are open**, which is why
transactional providers publish those alternatives.

Check before assuming the credentials are wrong:

```bash
docker exec <api-container> node -e '
  const net = require("net")
  const s = net.connect(2587, "smtp.resend.com", () => { console.log("open"); s.destroy() })
  s.setTimeout(6000, () => { console.log("timed out"); process.exit(0) })
  s.on("error", e => console.log("refused:", e.code))'
```

Use 2587 (STARTTLS) or 2465 (implicit TLS). `SMTP_PORT` drives which one the API negotiates.

## Kubernetes (k3s) cutover

Moves production from the compose stack to single-node k3s on the same server
([ADR-0081](../architecture/0081-single-node-k3s-production.md)). The manifests are
`infra/k8s/overlays/prod`; `infra/k8s/README.md` explains them. Downtime: the database dump,
restore and first rollout, typically 10–20 minutes. Audio needs no move: it is already in R2.

Production ran this cutover on 2026-12-01 at v3.1.1; the steps below are the ones that worked,
including the checks that live run added.

**Before the window**

1. The release containing `infra/k8s/deploy.sh` is deployed, so the scripts are on the server.
2. If `ufw` is active (`sudo ufw status`), allow the cluster's internal networks. Its default
   `deny (incoming)` also drops pod-to-pod traffic, so k3s installs cleanly but pods never reach
   CoreDNS or each other. Nothing new is exposed to the internet, and the API port 6443 stays
   closed: `kubectl` runs on the server.
   ```bash
   sudo ufw allow from 10.42.0.0/16 to any comment 'k3s pods'
   sudo ufw allow from 10.43.0.0/16 to any comment 'k3s services'
   ```
3. Install k3s, as root, any time before the window (it waits harmlessly for ports 80/443).
   k3s's own `kubectl` reads the root-only `/etc/rancher/k3s/k3s.yaml` unless `KUBECONFIG` is
   set, so point the deploy user's shell at its copy once; `deploy.sh` and the deploy workflow
   set it themselves.
   ```bash
   sudo bash ~/bitrate/infra/k8s/install-k3s.sh bitrate
   echo 'export KUBECONFIG=$HOME/.kube/config' >> ~/.bashrc && source ~/.bashrc
   kubectl get nodes                                    # Ready
   kubectl run dnstest --rm -it --restart=Never --image=busybox:1.37 -- \
     nslookup kubernetes.default.svc.cluster.local      # Address: 10.43.0.1
   ```
4. Render the manifests and pre-pull every image they use, so the window does not wait for
   downloads. The list comes from the render, with the same tag substitution as `deploy.sh`:
   ```bash
   cd ~/bitrate
   TAG=$(grep '^IMAGE_TAG=' .env | cut -d= -f2)
   kubectl kustomize infra/k8s/overlays/prod \
     | sed -E "s#(ghcr\.io/lordpluha/bitrate/(api|web-player|web-artists|admin|docs|storybook)):[^[:space:]\"']+#\1:${TAG}#g" \
     > /tmp/bitrate-k8s.yaml && echo "render ok ($TAG)"
   grep -oE 'image: *[^ ]+' /tmp/bitrate-k8s.yaml | awk '{print $2}' | tr -d '"' | sort -u > /tmp/bitrate-images.txt
   while read -r img; do echo "== $img"; sudo k3s crictl pull "$img" >/dev/null && echo ok || echo FAILED; done < /tmp/bitrate-images.txt
   ```
5. Make the certbot renewal script's nginx reload work in both runtimes. Cron has neither the
   deploy user's `PATH` nor `KUBECONFIG`, so both are explicit; certbot itself still runs as a
   Docker container and writes to the same host paths the edge pod mounts.
   ```bash
   docker exec bitrate-nginx-prod nginx -s reload 2>/dev/null \
     || KUBECONFIG="$HOME/.kube/config" /usr/local/bin/kubectl -n bitrate exec deploy/nginx -- nginx -s reload 2>/dev/null \
     || true
   ```
6. Check for future premieres. The cluster's Redis starts empty; scheduled jobs re-register at
   boot and the API re-queues premieres whose time has passed, but a premiere still ahead loses
   its delayed job. If this prints anything but `0`, move the Redis data as well or plan around
   those releases:
   ```bash
   docker exec bitrate-postgres-prod sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM \"Release\" WHERE status = '"'"'SCHEDULED'"'"' AND \"scheduledAt\" > now() AND \"deletedAt\" IS NULL"'
   ```

**In the window**, from `~/bitrate`:

1. Stop the writers, but leave the worker running so it drains the queues. Repeat the check
   until every queue shows `wait=0 active=0`, then stop the worker: queued jobs do not move to
   the cluster's Redis.
   ```bash
   DC="docker compose --env-file .env -f infra/docker-compose.prod.yaml"
   $DC stop api admin-api
   docker exec bitrate-redis-prod sh -c 'for q in audio-processing release-publishing notifications promotion support-knowledge support-telegram; do printf "%-20s wait=%s active=%s\n" $q "$(redis-cli --no-auth-warning -a "$REDIS_PASSWORD" LLEN bull:$q:wait)" "$(redis-cli --no-auth-warning -a "$REDIS_PASSWORD" LLEN bull:$q:active)"; done'
   $DC stop worker
   ```
2. Dump the database and check the dump **before** `down`. While compose is still up, an empty or
   truncated dump costs nothing: `$DC start api admin-api worker` and the site is back.
   ```bash
   docker exec bitrate-postgres-prod sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > ~/cutover.dump
   ls -lh ~/cutover.dump
   docker exec -i bitrate-postgres-prod pg_restore -l < ~/cutover.dump | grep -c "TABLE DATA"   # one per table
   ```
3. Switch. `--data` starts only Postgres (Redis and Qdrant are Deployments and come up with the
   apps); restore once `postgres-0` is `1/1 Running`.
   ```bash
   $DC down                                            # frees 80/443; volumes stay for the rollback
   bash infra/k8s/deploy.sh --data
   kubectl -n bitrate exec -i postgres-0 -- sh -c \
     'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --exit-on-error' < ~/cutover.dump
   kubectl -n bitrate exec postgres-0 -- sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM _prisma_migrations"'
   bash infra/k8s/deploy.sh                            # migrations (none pending), then every app
   ```

The dump must be restored whole before the full deploy: the migration Job refuses a database that
has tables but no `_prisma_migrations` (Prisma P3005), and stops before touching the apps.

**Verify**

- `kubectl -n bitrate get pods` — all Running (cloudflared included); `migrate` is Completed.
- The public hosts load; an old track plays; an upload is processed; the operator panel opens
  through the tunnel.
- Client addresses survive: after a few requests, `kubectl -n bitrate logs deploy/nginx --tail=20`
  shows public IPs, not `10.42.x.x`. If it shows cluster addresses, stop and roll back: the API's
  rate limits and audit log depend on them. The `ssl_stapling ignored` warning at startup is
  harmless: Let's Encrypt certificates no longer carry an OCSP responder.
- `kubectl -n bitrate exec deploy/nginx -- nginx -s reload` succeeds, so certificate renewals
  reach nginx.
- Backups now run as CronJobs; run one instead of waiting for the schedule. It prints only the
  latest snapshot; the cluster continues the compose stack's retention chain (`--host bitrate`).
  ```bash
  kubectl -n bitrate create job backup-postgres-manual --from=cronjob/backup-postgres
  kubectl -n bitrate wait --for=condition=complete job/backup-postgres-manual --timeout=10m
  kubectl -n bitrate logs job/backup-postgres-manual | tail -5
  ```

**Switch the pipeline**: set the `production` environment variable `DEPLOY_RUNTIME=k8s`, then
`gh workflow run deploy.yml --ref master -f mode=redeploy -f image-tag=<tag>`. The run's preflight
prints `k3s is ready`, the deploy step `... to k8s.` and it ends with "Deployed". From then on every
release deploys to the cluster.

**Rollback** (the compose stack and its volumes are untouched):

```bash
kubectl -n bitrate exec postgres-0 -- sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > ~/rollback.dump   # only if k3s took writes
sudo /usr/local/bin/k3s-killall.sh                    # stops every pod, frees 80/443
docker compose --env-file .env -f infra/docker-compose.prod.yaml up -d
# writes made on k3s: pg_restore --clean ~/rollback.dump into bitrate-postgres-prod
```

Set `DEPLOY_RUNTIME=compose` (or delete it). The certbot reload line needs no change: it tries
compose first. After a stable week, `docker compose ... down -v` removes the compose volumes for
good.

## Monitoring

The API exposes Prometheus metrics at `/metrics` under the names `bitrate_api_http_requests_total`
and `bitrate_api_http_request_duration_ms_sum`. Every scrape needs `METRICS_TOKEN` (32 characters
or more) as a bearer token; without one set, the endpoint answers 404.

### Grafana, metrics and logs

`https://metrics.bitrate.me` is Grafana: metrics for 30 days, and the logs of every Bitrate pod for
30 days in the R2 bucket `bitrate-logs` (Explore → Loki, e.g. `{app="api", level="error"}`). It runs
in the `monitoring` namespace and is deployed after the apps; a failure there is a warning, never a
failed deploy. Until the settings below exist, that step is skipped.

The **Uptime** dashboard shows the availability of each public site against the 99.5% target. The
sites are asked for every 30 seconds from the server itself, through Cloudflare. Time without
measurements counts as downtime, so a server outage lowers the numbers, and so does an outage of
monitoring alone.

One-time setup:

1. **R2**: create a private bucket `bitrate-logs` and an API token with Object Read & Write on that
   bucket only.
2. **GitHub**, `production` environment secrets: `LOGS_S3_ACCESS_KEY` and `LOGS_S3_SECRET_KEY` (from
   that token), `GRAFANA_ADMIN_PASSWORD` (16 characters or more), `METRICS_TOKEN`
   (`openssl rand -hex 32`). The endpoint defaults to `S3_ENDPOINT`, the bucket to `bitrate-logs`.
3. **Server**, once, as root (new servers get it from `install-k3s.sh`):
   `echo 'fs.inotify.max_user_instances = 1024' > /etc/sysctl.d/60-bitrate-inotify.conf && sysctl --system`
4. **Cloudflare Access**: a self-hosted application for `metrics.bitrate.me` with the same policy as
   `admin.bitrate.me`. Create it before the next step, or Grafana's login page is public meanwhile.
5. **Cloudflare tunnel** of its own, not the one serving `admin.bitrate.me`: public hostname
   `metrics.bitrate.me`, service `http://grafana.monitoring.svc.cluster.local:3000`. Put its token in
   the GitHub secret `GRAFANA_TUNNEL_TOKEN`.

6. **Telegram alerts**: create a staff bot with @BotFather, add it to the staff group, and save its token
   and the group's ID as the *repository* secrets `TELEGRAM_STAFF_BOT_TOKEN` and
   `TELEGRAM_STAFF_CHAT_ID`. Without them everything else works, but no alert is delivered. The rules
   are in `infra/observability/grafana/alerting/rules.yml`.

`GRAFANA_ADMIN_PASSWORD` applies to an empty Grafana volume only; change the password later in
Grafana. To remove monitoring: delete the tunnel hostname, then
`kubectl delete -k infra/k8s/monitoring`. The app data is not touched; the metrics history is
deleted, the logs stay in R2.

Container logs are capped at 10 MB × 3 files per service in the production compose. Without that
cap Docker's json-file driver grows until the disk is full.

`[platform] Release Monitoring` (`monitoring.yml`) checks production from outside every 15 minutes: the
public endpoints from the README's "Live sites" must answer, and each TLS certificate must have at
least 14 days left. An outage sends one message to the staff Telegram group, and recovery another;
nothing about it is posted in the public repository. The admin
API is checked only if the repository secrets `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` hold
a Cloudflare Access service token.

## Security checklist

- [ ] Key-only SSH, firewall limited to 22/80/443, `fail2ban` running
- [ ] `TRUST_PROXY_HOPS=1` — otherwise rate limiting sees only nginx
- [ ] **Rotate the credentials the removed admin panel published.** Its Kottster secret key,
      API token, JWT salt, and root password were literals in a public repository until
      [ADR-0025](../architecture/0025-remove-admin-panel.md) deleted the app. Deleting the
      code does not un-publish them: revoke the Kottster API token in its dashboard.
- [ ] `JWT_SECRET` generated, not invented
- [ ] Postgres and Redis have no published ports
- [ ] Backups running and restored at least once as a test
- [ ] **GHCR package visibility reviewed.** The published images and their build caches are
      readable without authentication by default. The application images are meant to be pullable
      by the server, but `cache/*` serves no one outside CI and exports intermediate build stages,
      so anything that reaches a build context reaches it too.
- [ ] **Committed env files audited.** `apps/api/.env.development`, `apps/api/.env.test` and
      `apps/web-player/.env.development` are tracked in a public repository — Jest and the E2E
      suite read the first one, so they cannot simply be deleted. Confirm they hold only local
      placeholders; anything real in them is already published.
- [ ] `DEPLOY_SSH_HOST_KEY` pinned. Until it is set the deploy trusts the host key it sees on
      first connection, which is weaker than verification — read the fingerprint from the deploy
      log, check it against the server, then set the variable.

## Related

- [Docker setup](./docker.md) — the compose stacks and local development
- [Environment variables](../guides/environment.md)
- [ADR-0024](../architecture/0024-rebrand-to-bitrate.md) — infrastructure identifiers
