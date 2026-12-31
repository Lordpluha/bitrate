---
sidebar_position: 5
verified_commit: da885e0c1
---

# Infrastructure and DevOps architecture

## Deployment

Status: Implemented

Production is one server with single-node k3s ([ADR-0081](../0081-single-node-k3s-production.md)). Every Deployment runs one replica.

```mermaid
flowchart TB
  subgraph vps["Server, k3s single node"]
    direction LR
    subgraph ns1["namespace bitrate"]
      ng["nginx"]
      web["web-player, web-artists, admin,<br/>support-chat, docs, storybook"]
      be["api, admin-api, worker"]
      nsv["notifications-service"]
      cfd["cloudflared"]
      st["StatefulSets: postgres,<br/>postgres-notifications, rabbitmq"]
      rd["redis with a 2 GiB volume"]
      qd["qdrant, emptyDir"]
      jobs["Jobs: migrate, migrate-notifications<br/>CronJobs: backups"]
    end
    ng ~~~ st
    web ~~~ rd
    be ~~~ qd
    nsv ~~~ jobs
    subgraph ns2["namespace monitoring"]
      mon["prometheus, loki, alloy, grafana,<br/>exporters, cloudflared"]
    end
    host["Host paths: /etc/letsencrypt, ACME webroot"]
  end
  ghcr[("GHCR")] -->|"images by release tag"| ns1
  r2[("Cloudflare R2")]
  be --> r2
  mon --> r2
  jobs --> r2
  host --> ng
```

Sources: `infra/k8s/base`, `infra/k8s/overlays/prod`, `infra/k8s/components/notifications`, `infra/k8s/monitoring`

## Network topology

Status: Implemented

Only nginx is published. `admin` and `metrics` have no public DNS path to the server; they exist only behind Cloudflare tunnels.

```mermaid
flowchart LR
  net((Internet))
  cf["Cloudflare edge and Access"]
  subgraph server["Server"]
    lb["nginx-public, 80 and 443<br/>externalTrafficPolicy Local"]
    ng["nginx"]
    t1["cloudflared, bitrate"]
    t2["cloudflared, monitoring"]
    subgraph svc["ClusterIP services"]
      s1["web-player 3001"]
      s2["web-artists 3002"]
      s3["api 3000"]
      s4["notifications 3010"]
      s5["support-chat, docs, storybook 8080"]
      s6["admin 3005"]
      s7["admin-api 3007"]
      s8["grafana 3000"]
    end
  end
  net --> lb --> ng
  net --> cf
  cf -->|"admin.bitrate.me"| t1 -->|"8081"| ng
  cf -->|"metrics.bitrate.me"| t2 --> s8
  ng -->|"bitrate.me"| s1
  ng -->|"artists."| s2
  ng -->|"api."| s3
  ng -->|"api. /me/notifications"| s4
  ng -->|"support., docs., ui."| s5
  ng -->|"8081 only"| s6 & s7
```

Sources: `infra/k8s/overlays/prod/edge.yaml`, `infra/k8s/overlays/prod/cloudflared.yaml`, `infra/k8s/monitoring/cloudflared.yaml`, `infra/nginx/templates/prod.conf.template`

## Traffic flow

Status: Implemented

What nginx decides for a request to `api.bitrate.me`.

```mermaid
flowchart TB
  r([Request]) --> h{"Port 80?"}
  h -- yes --> acme{"ACME challenge?"}
  acme -- yes --> file["Serve from the webroot"]
  acme -- no --> r301["301 to HTTPS"]
  h -- no --> ip["Real address from CF-Connecting-IP,<br/>trusted from Cloudflare ranges only"]
  ip --> adm{"/v1/admin?"}
  adm -- yes --> n404["404"]
  adm -- no --> nt{"/me/notifications?"}
  nt -- yes --> ns["notifications-service<br/>10 r/s, burst 20"]
  nt -- no --> cm{"/tracks/:id/cmaf/?"}
  cm -- yes --> med["api, media zone<br/>20 r/s, burst 60"]
  cm -- no --> st{"/static/ or /swagger?"}
  st -- yes --> plain["api, no edge limit"]
  st -- no --> gen["api<br/>10 r/s, burst 20"]
```

Sources: `infra/nginx/templates/prod.conf.template`, `infra/nginx/snippets/api-routes.conf`, `infra/nginx/snippets/upstreams.conf`, `infra/nginx/services/notifications.conf`

## Kubernetes architecture

Status: Implemented

Kustomize layers. Local k3d and production share `base`.

```mermaid
flowchart TB
  base["base<br/>api, admin-api, worker, web apps,<br/>postgres, redis, qdrant,<br/>migrate, NetworkPolicies, backups"]
  comp["components/notifications<br/>service, rabbitmq, postgres,<br/>migrate, backup"]
  local["overlays/local (k3d)<br/>Traefik, SeaweedFS, Mailpit,<br/>Secret from .env"]
  prod["overlays/prod (k3s)<br/>GHCR tags, nginx, cloudflared,<br/>docs, storybook, Redis volume"]
  mon["monitoring<br/>applied by its own script"]
  ngx["infra/nginx ConfigMaps"]
  bk["infra/backup scripts ConfigMap"]
  bk --> base
  base --> local & prod
  comp --> local & prod
  ngx --> prod
  obs["infra/observability ConfigMaps"] --> mon
```

Every pod runs as a non-root user with a read-only root filesystem, no added capabilities and the RuntimeDefault seccomp profile. The nginx master process is the one exception, because it reads certbot's keys.

Sources: `infra/k8s`, `infra/nginx/kustomization.yaml`, `infra/backup/kustomization.yaml`, `infra/observability/kustomization.yaml`

## CI/CD pipeline

Status: Implemented

From a pull request to production.

```mermaid
flowchart TB
  subgraph pr["Pull request to develop"]
    p1["Changed-app checks:<br/>lint, types, tests, image build, Trivy"]
    p2["Monorepo gates:<br/>lint, types, knip"]
    p3["Mutation testing, 80%"]
    p4["Security: audit, TruffleHog,<br/>Trivy, CodeQL, zizmor"]
    p5["PR scope"]
  end
  pr --> dev["develop"]
  dev -->|"Cut Release, by hand"| rp["Release PR to master<br/>version from changesets, signed commit"]
  rp -->|"a person merges"| pub["Publish run"]
  pub --> tag["Tag and GitHub Release"]
  tag --> img["8 images to GHCR"]
  tag --> app["Desktop installers and Android APK"]
  tag --> bm["Back-merge PR to develop"]
  img --> gate{"Reviewer approves<br/>production"}
  gate --> env["Render .env over SSH"] --> dep["infra/k8s/deploy.sh"]
  dep --> hc["Probe public endpoints"]
```

Sources: `.github/workflows`, `infra/k8s/deploy.sh`

## Environments

Status: Partial

There is no staging environment. The deploy workflow takes the environment name as input, so adding one means a new GitHub environment and a new caller.

```mermaid
flowchart LR
  nat["Native<br/>pnpm dev, infra in compose"] --> dc["Docker compose dev<br/>profiles: apps, observability, docs,<br/>mobile, desktop, notifications"]
  dc --> k3d["k3d local<br/>production images, NODE_ENV production"]
  k3d --> ci["CI<br/>test databases"]
  ci --> stg["Staging"]:::planned
  stg -.-> prod["Production<br/>k3s, R2, Cloudflare"]
  ci --> prod
  prod --- rb["Compose production<br/>rollback path, without notifications"]
  classDef planned stroke-dasharray:5 5
```

Sources: `infra/docker-compose.dev.yaml`, `infra/docker-compose.prod.yaml`, `infra/k8s/k3d.yaml`, `infra/k8s/README.md`, `.github/workflows/deploy.yml`

## Infrastructure dependencies

Status: Implemented

What has to be up for each process to pass its readiness check, and what it can live without.

```mermaid
flowchart LR
  api["api, admin-api"]
  wk["worker"]
  ns["notifications-service"]
  pg[("PostgreSQL")]
  rd[("Redis")]
  r2[("R2")]
  mq{{"RabbitMQ"}}
  qd[("Qdrant")]
  ai["AI providers"]
  pgn[("Notifications DB")]

  api ==>|"readiness"| pg & rd & r2
  api -.->|"events wait in the outbox"| mq
  api -.->|"chat hands off to an operator"| qd & ai
  wk ==> pg & rd & r2
  ns ==>|"readiness"| pgn
  ns -.-> mq
```

Solid: required. Dashed: the process keeps serving without it. The notifications service still answers reads while the broker is down.

Sources: `apps/api/src/app.controller.ts`, `apps/notifications-service/src/health.controller.ts`, `apps/api/src/modules/support/chat/support-turn.service.ts`, `apps/api/src/modules/notifications`

## Scaling architecture

Status: Partial

Nothing scales out today: one node, one replica each, no autoscaler. The diagram shows what is ready for a second replica and what is not.

```mermaid
flowchart TB
  subgraph ready["Safe with more replicas"]
    a["api: throttling, locks and<br/>play sessions are in Redis;<br/>the outbox claim is conditional"]
    w["worker: BullMQ hands out jobs,<br/>2 per process"]
    n["notifications-service: competing consumers;<br/>its rate limit counts per replica"]
    f["Web apps: stateless"]
  end
  subgraph limits["Limits"]
    p["PostgreSQL: one writer, no pooler"]
    r["Redis: cache and job queues in one instance"]
    node["One node: a second replica<br/>does not survive its loss"]
    x["track-similarity: pairs computed in memory"]
  end
  a --> p & r
  w --> r
  ready --> node
  nx["Next step from the roadmap:<br/>PgBouncer, then replicas"]:::planned
  p -.-> nx
  classDef planned stroke-dasharray:5 5
```

Sources: `infra/k8s/base`, `apps/api/src/infra/observability/redis-throttler.storage.ts`, `apps/api/src/modules/notifications/notification-outbox-relay.service.ts`, `apps/docs/docs/strategy/tech-roadmap.md`

## Release strategy

Status: Implemented

Rolling update with migrations first. A failed migration leaves the old version running.

```mermaid
sequenceDiagram
  autonumber
  participant G as GitHub Actions
  participant S as Server, deploy.sh
  participant K as k3s

  G->>S: .env, infra files, IMAGE_TAG
  S->>K: Apply Secrets
  S->>K: Apply the data layer, wait for StatefulSets
  S->>K: Run migrate and migrate-notifications
  alt A migration fails
    K-->>S: Job failed
    S-->>G: Stop, apps untouched
  else Migrated
    S->>K: Apply Deployments
    K->>K: maxSurge 1, maxUnavailable 0
    K-->>S: Rollout finished
    S->>K: Deploy monitoring, failure is only a warning
    G->>S: Probe public endpoints
  end
  Note over G,K: Rollback: run deploy.yml at an older tag with mode redeploy
```

Desktop and Android read `latest.json` and `latest-android.json` from the GitHub Release to offer updates.

Sources: `infra/k8s/deploy.sh`, `.github/workflows/deploy_reusable.yml`, `.github/workflows/release_apps_reusable.yml`, `apps/docs/docs/infrastructure/deployment.md`

## Multi-region architecture

Status: Not used

Bitrate runs in one region on one server. The sketch shows what a second region would have to add.

```mermaid
flowchart LR
  subgraph now["Today"]
    dns["DNS"] --> one["One server"] --> r2[("R2")]
  end
  subgraph later["Sketch, not planned"]
    gd["Geo routing"]:::planned
    ra["Region A: primary DB"]:::planned
    rb["Region B: read replica"]:::planned
    r3[("R2, already outside the server")]
    gd -.-> ra & rb
    ra -.->|"streaming replication"| rb
    ra -.-> r3
    rb -.-> r3
  end
  classDef planned stroke-dasharray:5 5
```

Before that, play sessions, throttling and job queues need an owner region, because all three live in one Redis.

Sources: `infra/k8s/overlays/prod`, `infra/k8s/k3d.yaml`
