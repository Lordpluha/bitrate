---
sidebar_position: 7
verified_commit: da885e0c1
---

# Reliability and observability architecture

## Observability architecture

Status: Implemented

```mermaid
flowchart LR
  subgraph b["namespace bitrate"]
    api["api, admin-api"]
    wk["worker 9101"]
    ns["notifications-service"]
    mq{{"rabbitmq 15692"}}
    logs["Pod logs, pino JSON"]
  end
  subgraph m["namespace monitoring"]
    ex["postgres, redis, node exporters"]
    pr["Prometheus<br/>scrape 30 s, keep 30 days"]
    al["Alloy"]
    lk["Loki"]
    gr["Grafana"]
  end
  kub["kubelet cAdvisor"]
  api & wk & ns -->|"/metrics, bearer token"| pr
  mq --> pr
  ex --> pr
  kub --> pr
  logs --> al --> lk --> r2[("R2, 30 days")]
  pr & lk --> gr
  gr -->|"alerts"| tg["Staff Telegram group"]
  op([Operator]) -->|"Cloudflare Access and login"| gr
  api & ns -->|"errors, traces, 10% sample"| se["Sentry"]
  fe["web-player, web-artists"] --> se
```

Sources: `infra/k8s/monitoring`, `infra/observability`, `apps/api/src/instrument.ts`, `apps/api/src/infra/observability`, `apps/notifications-service/src/instrument.ts`

## High availability

Status: Partial

The server is a single point of failure, accepted within a 99.5% target ([ADR-0081](../0081-single-node-k3s-production.md)). What exists protects against bad deploys and crashed processes, not against losing the node.

```mermaid
flowchart TB
  subgraph have["In place"]
    h1["Zero-downtime rollout:<br/>new pod ready before the old one stops"]
    h2["Restart by liveness probes"]
    h3["Graceful worker stop, 660 s"]
    h4["Audio and backups outside the server"]
    h5["Separate notifications service and database"]
  end
  subgraph gap["Single points of failure"]
    g1["Server"]
    g2["PostgreSQL"]
    g3["Redis"]
    g4["nginx"]
  end
  g1 -->|"holds"| g2 & g3 & g4
  rec["Recovery: reinstall k3s,<br/>deploy, restore from R2"]
  g1 --> rec
  h4 --> rec
```

Sources: `infra/k8s/base`, `infra/k8s/base/worker.yaml`, `apps/docs/docs/architecture/0081-single-node-k3s-production.md`

## Failure flow

Status: Implemented

What a listener or an artist sees when one dependency stops.

```mermaid
flowchart LR
  f1["RabbitMQ down"] --> e1["Events wait in the outbox"] --> u1["Notifications arrive later"]
  f2["Qdrant or AI provider down"] --> e2["Support turn hands off"] --> u2["A person answers"]
  f3["Promotion model fails"] --> e3["Fallback model if one is set,<br/>then FAILED"] --> u3["Artist can start it again"]
  f4["Worker killed mid-job"] --> e4["BullMQ stalled check,<br/>retry up to the limit"] --> u4["Track takes longer"]
  f5["Conversion keeps failing"] --> e5["Dead-letter queue, Sentry,<br/>track FAILED"] --> u5["Artist sees the error"]
  f6["notifications-service down"] --> e6["Queue keeps the messages"] --> u6["Inbox unavailable, player works"]
  f7["support-chat down"] --> e7["Host page renders without it"] --> u7["No chat button"]
  f8["R2, Redis or PostgreSQL down"] --> e8["Readiness fails"] --> u8["API unavailable"]
```

Sources: `apps/api/src/modules/notifications`, `apps/api/src/modules/support/chat/support-turn.service.ts`, `apps/api/src/modules/promotion/ai/generator`, `apps/api/src/modules/tracks/processing/audio-processing.consumer.ts`, `apps/api/src/app.controller.ts`, `apps/web-player/src/features/SupportChat`

## Disaster recovery

Status: Partial

The backups are restored automatically every week. The full server rebuild is described in documents and has no automated rehearsal. Up to 6 hours of database writes can be lost.

```mermaid
flowchart TB
  d([Server lost]) --> s1["New server, harden, issue TLS"]
  s1 --> s2["install-k3s.sh"]
  s2 --> s3["Run the deploy with --data:<br/>secrets and data layer only"]
  s3 --> s4["Restore both databases<br/>from restic"]
  s4 --> s5["Full deploy of the last tag"]
  s5 --> s6["Knowledge index rebuilds itself"]
  s6 --> s7["Probe the endpoints, switch DNS"] --> ok([Service back])
  a["Audio needs no restore,<br/>it is in R2"] --- s5
  l["Lost with the server:<br/>metrics, queued jobs,<br/>recent logs"] --- d
```

Sources: `infra/k8s/deploy.sh`, `infra/k8s/install-k3s.sh`, `infra/k8s/backup/README.md`, `apps/docs/docs/infrastructure/deployment.md`

## Backup and restore

Status: Implemented

```mermaid
flowchart LR
  pg[("postgres")] -->|"00:15, then every 6 h UTC"| b1["pg_dump into restic"]
  pgn[("postgres-notifications")] -->|"00:45, then every 6 h UTC"| b2["pg_dump into restic,<br/>then verify"]
  r2[("bitrate-audio")] -->|"03:45 daily"| b3["rclone sync"]
  b1 & b2 --> rs[("restic repository, encrypted<br/>4 latest, 7 daily, 4 weekly, 6 monthly")]
  b3 --> cur[("audio/current")]
  b3 -->|"removed objects"| del[("audio/deleted, 30 days")]
  rs -->|"Sunday 05:30"| v["backup-verify:<br/>restore into a throwaway PostgreSQL,<br/>count tables, read 10% of the data"]
```

Sources: `infra/k8s/backup/cronjobs.yaml`, `infra/k8s/components/notifications/backup.yaml`, `infra/backup`

## Alerting flow

Status: Implemented

Two independent paths, so that a dead server is still reported.

```mermaid
flowchart LR
  subgraph inside["Inside: Grafana, every minute"]
    r1["Service down 3 min"]
    r2["5xx over 2% in 10 min"]
    r3["p95 over 2 s for 10 min"]
    r4["Audio queue stuck"]
    r5["Notifications or RabbitMQ down"]
    r6["Messages in the DLQ"]
    r7["Outbox older than 10 min"]
    r8["Disk under 15%, memory under 10%"]
  end
  subgraph outside["Outside: GitHub Actions"]
    o1["Public endpoints, every 15 min"]
    o2["Certificates"]
  end
  gp["Group by alert, wait 30 s,<br/>repeat after 12 h"]
  r1 & r2 & r3 & r4 & r5 & r6 & r7 & r8 --> gp --> tg["Staff Telegram group"]
  o1 & o2 -->|"on failure"| tg
  se["Sentry"] -->|"its own rules"| dev([Developer])
```

Sources: `infra/observability/grafana/alerting`, `.github/workflows/monitoring.yml`, `.github/workflows/monitoring_reusable.yml`, `.github/workflows/monitoring_health_reusable.yml`

## Incident management

Status: Partial

Alerts and rollback exist. There is no on-call rotation, status page or written severity process in the repository, so the dashed steps are a proposal.

```mermaid
flowchart LR
  a([Alert in Telegram]) --> t["Triage in Grafana and Sentry"]
  t --> k{"Caused by a release?"}
  k -- yes --> rb["Redeploy the previous tag"]
  k -- no --> run["Runbook: DLQ, outbox,<br/>worker, storage"]
  rb & run --> v["Probe and watch the alert resolve"]
  v --> iss["Issue and fix"]
  t -.-> sev["Set a severity"]:::planned
  sev -.-> st["Status page"]:::planned
  iss -.-> pm["Postmortem"]:::planned
  classDef planned stroke-dasharray:5 5
```

Sources: `infra/k8s/README.md`, `apps/docs/docs/infrastructure`, `infra/observability/grafana/alerting/contact-points.yml`

## Health checks

Status: Implemented

```mermaid
flowchart TB
  subgraph k["Kubernetes probes"]
    st["startup: up to 3 min"] --> lv["liveness: /health/live<br/>every 20 s, 3 failures restart"]
    st --> rd["readiness: /health/ready<br/>every 10 s, failure removes from the Service"]
  end
  rd --> c1["PostgreSQL ping"] & c2["Redis PING"] & c3["Storage check"]
  c1 & c2 & c3 --> to["Each limited to 2 s"]
  lv --> n["No dependencies"]
  ext["GitHub Actions, every 15 min"] -->|"public URL"| rd
```

The other processes answer simpler probes: the worker `/health/live` on 9101, the notifications service checks only its database, `web-player` answers `/api/health`, `web-artists` accepts a TCP connection and `support-chat` serves its manifest.

The status panel on the landing page reads the web player's health route, which asks the other services on the page's behalf:

```mermaid
flowchart LR
  lp["Landing status panel,<br/>once a minute"] --> h["web-player<br/>/api/health"]
  h -->|"3 s limit each"| a["web-artists<br/>home page"] & s["support-chat<br/>/mfecp/manifest.json"] & n["notifications-service<br/>/health/ready"]
```

Sources: `apps/api/src/app.controller.ts`, `infra/k8s/base/api.yaml`, `infra/k8s/base/worker.yaml`, `infra/k8s/base/web-player.yaml`, `apps/web-player/src/app/api/health`, `apps/notifications-service/src/health.controller.ts`, `.github/workflows/monitoring_health_reusable.yml`

## Load testing architecture

Status: Not used

The k6 suite was removed because nothing acted on its results ([ADR-0030](../0030-remove-performance-testing.md)). The ADR names the conditions for bringing it back; the sketch follows them.

```mermaid
flowchart LR
  tr["Trigger: real traffic, an incident,<br/>an SLA or a new audio path"]:::planned -.-> k6["k6 against k3d"]:::planned
  k6 -.->|"API_RATE_LIMIT_MAX raised"| api["api"]
  k6 -.->|"play sessions, Range requests"| api
  api -.-> pr["Prometheus histograms"]
  pr -.-> th{"p95 threshold"}:::planned
  th -.->|"fails"| ci["Pull request check"]:::planned
  classDef planned stroke-dasharray:5 5
```

The rate limit override already exists in the API for this purpose.

Sources: `apps/api/src/common/config/rate-limit.config.ts`, `apps/docs/docs/architecture/0030-remove-performance-testing.md`
