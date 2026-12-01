# ADR-0081: Production on single-node k3s

Status: Accepted

Date: 2026-11-30

## Context

Production runs `infra/docker-compose.prod.yaml` on one server, deployed by SSH from
`deploy_reusable.yml`. The availability target is 99.5% (about 3.6 hours of downtime a month),
so one node is enough; what compose lacks is declarative rollouts, health-driven restarts,
in-cluster network isolation and one description of the stack for every environment. Audio already
lives in Cloudflare R2 (ADR-0072), so the only stateful service that has to move is PostgreSQL.

## Decision

1. **k3s, one node, on the existing server**, version pinned in `infra/k8s/install-k3s.sh`.
   Traefik is disabled; k3s's service load balancer (servicelb) stays and publishes 80/443.
2. **The manifests are kustomize**: `infra/k8s/base` plus `overlays/local` (k3d) and
   `overlays/prod`. Production runs the GHCR release images at one tag; Postgres is the pinned
   pgvector alpine build (ADR-0080).
3. **The edge is the compose stack's nginx configuration**, mounted from ConfigMaps. Only the DNS
   resolver differs (`snippets/resolver.conf`), because nginx's resolver ignores search domains.
   Certificates and the ACME webroot stay on the host, so certbot is unchanged. Moving to Traefik
   and cert-manager is a separate decision, deliberately not taken together with the move.
4. **Secrets come from the GitHub environment**, rendered into the server's `.env` exactly as for
   compose; `infra/k8s/deploy.sh` turns that file into the `bitrate-env` Secret and the backup
   settings alone into `backup-env`. No secret lives in the repository or in a cluster tool.
5. **Deploys stay push-based over SSH**, with the cluster API never exposed. `deploy.sh` applies in
   the compose stack's order: data layer, then the migration Job (a failure stops before the apps),
   then the Deployments; a changed `.env` restarts them. The GitHub variable `DEPLOY_RUNTIME`
   (`compose` by default, `k8s` after the cutover) selects the path; setting it back is the
   rollback, with the compose stack and its volumes left in place.
6. **Defaults for every workload**: non-root and read-only root filesystems (nginx's master
   excepted, to read certbot's keys), startup and liveness probes, zero-downtime rollouts, and
   NetworkPolicies that admit only the API processes, migrations and backups to the data stores.

## Consequences

- One node means a node failure is an outage; recovery is a reinstall plus a restore from the R2
  backups, which the weekly restore check keeps proven. Within the 99.5% budget.
- k3s adds about 0.5 GB of memory and a second image store (containerd) next to Docker until the
  compose stack is removed.
- The certbot renewal hook must reload nginx in the cluster
  (`kubectl -n bitrate exec deploy/nginx -- nginx -s reload`) instead of the compose container.
- Third-party images are pinned to exact versions: a moving tag is never pulled again by the
  cluster, so updates arrive as reviewed changes.
- Client addresses reach nginx through servicelb with a local traffic policy; this is verified on
  the server during the cutover (deployment.md), not by the k3d rehearsal.

## Alternatives considered

- **A managed or multi-node cluster** — buys availability the 99.5% target does not need, at a
  monthly cost and with storage that has to be replicated.
- **GitOps (Argo CD, Flux)** — another controller with its own credentials and UI on an 8 GB
  host, for one cluster and one deploy path that already exists.
- **Traefik with cert-manager now** — rewrites the proven nginx configuration (rate limits, upload
  size, H2C protection, the operator listener) in the same change as the platform move.
- **SOPS / Sealed Secrets** — would add a key to manage while the GitHub environment already holds
  every value and renders it for compose.
