# Kubernetes (k3s / k3d)

The whole stack as Kubernetes manifests: a local [k3d](https://k3d.io) cluster built from the
production Dockerfiles, and the production overlay for single-node k3s, which has served
production since 2026-12-01. `infra/docker-compose.prod.yaml` is the rollback path.

```
infra/k8s/
  base/             every workload both environments run, plus NetworkPolicies
  monitoring/       production metrics, logs and Grafana, in their own namespace (ADR-0082)
  backup/           backup CronJobs (runbook: backup/README.md); scripts in infra/backup
  overlays/local/   k3d: Traefik on *.bitrate.localhost, SeaweedFS, Mailpit, Secret from .env
  overlays/prod/    k3s: GHCR images, nginx edge (infra/nginx), Cloudflare tunnel, docs, storybook
  components/notifications/     notifications-service, RabbitMQ and their PostgreSQL (ADR-0090)
  components/support/           support-service and its PostgreSQL (ADR-0092)
  k3d.yaml          the local cluster's definition
```

## Local cluster

```sh
cp infra/k8s/overlays/local/.env.example infra/k8s/overlays/local/.env   # once; dev-only values
task k8s:cluster                           # create the cluster (ports 80 and 443 on the host)
task k8s:build                             # build the app images and import them
task k8s:up                                # kubectl apply -k infra/k8s/overlays/local
```

An `.env` from before the move to overlays still sits at `infra/k8s/.env`: move it to
`infra/k8s/overlays/local/.env` (and add `QDRANT_API_KEY` from the example if it lacks it).

| URL | Service |
|---|---|
| https://bitrate.localhost | web-player |
| https://api.bitrate.localhost | api |
| https://artists.bitrate.localhost | web-artists |
| https://support.bitrate.localhost | support-chat |
| https://admin.bitrate.localhost | admin + admin-api |
| https://mail.bitrate.localhost | Mailpit — every email the stack sends |

Everything is served over HTTPS with Traefik's self-signed certificate: accept it once per host.
It has to be HTTPS — the images run with `NODE_ENV=production`, so session cookies are `Secure`,
and the web-player and web-artists builds refuse plain-HTTP origins in a deployable image.

After a rebuild: `task k8s:build && task k8s:restart`. Remove everything: `task k8s:down`.
Images vanished after the cluster sat stopped (kubelet's image GC on a nearly full disk):
`k3d image import -m direct bitrate/api:dev bitrate/web-player:dev bitrate/web-artists:dev bitrate/support-chat:dev bitrate/admin:dev bitrate/notifications-service:dev bitrate/support-service:dev -c bitrate`.

## Production overlay

`task k8s:prod:render` prints it; nothing is applied. What differs from the local overlay:

- **Images** are `ghcr.io/lordpluha/bitrate/*` at one release tag (`images:` in
  `overlays/prod/kustomization.yaml`). Postgres is the pinned pgvector build on the alpine base
  (ADR-0080); never point it at a Debian pgvector image on the existing volume.
- **Secrets** `bitrate-env` and `backup-env` are not generated: the deploy renders them from the
  GitHub `production` environment, the same values the compose stack's `.env` carries.
- **Edge**: the compose stack's nginx configuration, mounted from ConfigMaps
  (`infra/nginx/kustomization.yaml`). Only `snippets/resolver.conf` differs: it points at the
  cluster DNS and sets `$svc_suffix`, because nginx's resolver ignores search domains.
  Ports 80/443 come from k3s's service load balancer (`nginx-public`, local traffic policy, so
  client addresses survive); `nginx:8081` stays internal for the Cloudflare tunnel.
  TLS certificates and the ACME webroot are the host paths certbot already uses.
- **nginx runs its master as root**, like the compose stack: it reads certbot's root-only keys.
  It keeps only CHOWN, SETUID, SETGID and NET_BIND_SERVICE, on a read-only root filesystem.
- **Redis** requires the password from the Secret and keeps its data on a volume; Postgres gets
  a 20 GiB volume. Qdrant stays on an emptyDir: the support knowledge index rebuilds at start.

The overlay was rehearsed on a throwaway k3d cluster with the published v3.0.0 images: every
public host over HTTPS, the HTTP redirect, the ACME path, the operator panel through
`nginx:8081`, the NetworkPolicies, and the backup, restore check and audio backup CronJobs.

## Notifications service

`apps/notifications-service` with RabbitMQ and its own PostgreSQL (ADR-0090). It needs the secrets
`RABBITMQ_PASSWORD` and `NOTIFICATIONS_POSTGRES_PASSWORD` (`openssl rand -hex 24` each; both are
fixed at the first start) and takes an optional `NOTIFICATIONS_SENTRY_DSN`. Check it with:

```sh
kubectl -n bitrate rollout status deployment/notifications-service
kubectl -n bitrate exec rabbitmq-0 -- rabbitmqctl -q -p bitrate list_queues name messages consumers
```

The compose stack (the rollback path) does not run the service: there clients get 404 for
notifications, and new events wait in the API's `NotificationOutbox` table.

**Alert "Messages in the DLQ".** The alert names the queue. A message failed 10 times or did not
match its schema. The service's logs name the reason (`moved to the DLQ`, `will be retried`), and so does Sentry. Look at
the messages without removing them, fix the cause, deploy, then move them back:

```sh
kubectl -n bitrate port-forward rabbitmq-0 15672    # user bitrate; Queues -> <queue>.dlq
```

There, *Get messages* with *Nack message requeue true* shows them, and *Move messages* to
the queue without `.dlq` handles them again; repeats are harmless. Purge the DLQ only if the messages
may be lost. Support queues also drop theirs after 7 days.

**Alert "Notification events not sent".** The API cannot reach the broker. Events wait in the API's `NotificationOutbox` table and go out by themselves.

## Support service

`apps/support-service` with its own PostgreSQL and the broker above (ADR-0092). It needs the secret
`SUPPORT_POSTGRES_PASSWORD` (`openssl rand -hex 24`, fixed at the first start) and takes an optional
`SUPPORT_SENTRY_DSN`.

**In production it runs without traffic for now.** The API still answers `/v1/support/*`. The switch
is adding `services/support.conf` to `infra/nginx/kustomization.yaml` and moving `QDRANT_URL` from
the API to the service; never give it to both, because they would rebuild one index at once.

The operator API on port 3012 has no sign-in of its own. A NetworkPolicy opens it to `admin-api`
only; keep it out of every ingress and nginx route.

**Alert "Telegram support replies not sent".** The service cannot reach the broker. Replies wait in
its `TelegramOutbox` table and go out by themselves.

## Conventions

- The images run with `NODE_ENV=production`, so mail must be configured (Mailpit locally).
- Every container sets CPU/memory requests and limits; CPU is written as `"1"` rather than
  `1000m` because the API server normalises it, and `kubectl apply` would otherwise report a
  change on every run.
- Every pod runs as a non-root user (nginx's master excepted, see above) with a read-only root
  filesystem, no privilege escalation, no extra capabilities and the `RuntimeDefault` seccomp
  profile; the paths a process writes to are `emptyDir` volumes. A new workload needs the same,
  or Trivy's IaC scan in CI fails the pull request.
- Overlay patches live inline in each `kustomization.yaml`: Trivy reads a patch file as a whole
  workload and would flag the security context the patch inherits from base.
- Third-party images are pinned to exact versions: on a cluster a moving tag (`latest`, `alpine`)
  is never pulled again.
- Data stores accept connections only from the pods that use them (`base/network-policies.yaml`);
  a new client of Postgres, Redis or Qdrant needs its `app` label added there.
- `migrate` and `seaweedfs-init` are Jobs, whose pod template cannot change in place. If an
  apply fails on them: `kubectl -n bitrate delete job migrate seaweedfs-init`, then apply again.
- Backups (CronJobs to an S3 target, R2 in production): [backup/README.md](backup/README.md).
