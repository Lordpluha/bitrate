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
  overlays/prod-notifications/  the same plus components/notifications
  components/notifications/     notifications-service, RabbitMQ and their PostgreSQL (ADR-0090)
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
| https://admin.bitrate.localhost | admin + admin-api |
| https://mail.bitrate.localhost | Mailpit — every email the stack sends |

Everything is served over HTTPS with Traefik's self-signed certificate: accept it once per host.
It has to be HTTPS — the images run with `NODE_ENV=production`, so session cookies are `Secure`,
and the web-player and web-artists builds refuse plain-HTTP origins in a deployable image.

After a rebuild: `task k8s:build && task k8s:restart`. Remove everything: `task k8s:down`.
Images vanished after the cluster sat stopped (kubelet's image GC on a nearly full disk):
`k3d image import -m direct bitrate/api:dev bitrate/web-player:dev bitrate/web-artists:dev bitrate/admin:dev bitrate/notifications-service:dev -c bitrate`.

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

`apps/notifications-service` with RabbitMQ and its own PostgreSQL. The local overlay always runs it.
In production the variable `NOTIFICATIONS_SERVICE` of the GitHub `production` environment decides;
every change of it takes a deploy.

| Value | Service and broker run | New notifications go to | Clients read from |
|---|---|---|---|
| `off` (default) | no | the API | the API |
| `idle` | yes | the API | the API |
| `write` | yes | the service | the API |
| `live` | yes | the service | the service |

**Switch on.**

1. Set the secrets `RABBITMQ_PASSWORD` and `NOTIFICATIONS_POSTGRES_PASSWORD` (`openssl rand -hex 24`
   each; both are fixed at the first start) and optionally `NOTIFICATIONS_SENTRY_DSN`.
2. Set `idle` and deploy. Continue only when the service is ready and its queue has a consumer:

   ```sh
   kubectl -n bitrate rollout status deployment/notifications-service
   kubectl -n bitrate exec rabbitmq-0 -- rabbitmqctl -q -p bitrate list_queues name messages consumers
   ```

3. Set `write` and deploy, then copy the old notifications (the command below).
4. Set `live` and deploy right after it: in between, clients do not see new notifications.
5. Run the copy once more. It never doubles rows, and picks up what was read in between.

```sh
kubectl -n bitrate exec postgres-0 -- sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "COPY (
  SELECT \"id\", \"userId\", \"type\", \"title\", \"body\", \"payload\", \"readAt\", \"createdAt\"
  FROM \"Notification\") TO STDOUT"' > notifications.tsv
kubectl -n bitrate cp apps/notifications-service/prisma/import-from-api.sql postgres-notifications-0:/tmp/import.sql
kubectl -n bitrate exec -i postgres-notifications-0 -- \
  psql -U notifications -d notifications -f /tmp/import.sql < notifications.tsv
rm notifications.tsv
```

`import-from-api.sql` is not among the files a deploy copies to the server: run this from a checkout
whose `kubectl` reaches the cluster.

**Switch back.** Set `idle` and deploy: the API handles and serves notifications again, and events
still in the outbox go through BullMQ. What the service stored meanwhile stays in its database and is
not shown. Going to `off` stops nothing by itself; delete the workloads by hand if they must go.

**Alert "Notifications in the DLQ".** An event failed 10 times or did not match its schema. The
service's logs name the reason (`moved to the DLQ`, `will be retried`), and so does Sentry. Look at
the messages without removing them, fix the cause, deploy, then move them back:

```sh
kubectl -n bitrate port-forward rabbitmq-0 15672    # user bitrate; Queues -> notifications_queue.dlq
```

There, *Get messages* with *Nack message requeue true* shows them, and *Move messages* to
`notifications_queue` handles them again; repeats are harmless. Purge the DLQ only if the events may
be lost.

**Alert "Notification events not sent".** The API cannot reach the broker or, without
`RABBITMQ_URL`, Redis. Events wait in the API's `NotificationOutbox` table and go out by themselves.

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
