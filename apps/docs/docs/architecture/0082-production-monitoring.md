# ADR-0082: Production monitoring in the cluster

Status: Accepted

Date: 2026-12-04

## Context

Prometheus, Grafana and Loki existed only in the dev stack (ADR-0044, ADR-0046). Production had
Sentry, an external check every six hours, and logs readable only over SSH. Production now runs on
single-node k3s (ADR-0081) with about 5 GB of memory free, and its audio and backups are in R2.

## Decision

1. **The dev stack's tools, deployed to k3s** from `infra/k8s/monitoring`, sharing its dashboards and
   datasources. Grafana is the only user interface; the admin panel stays business-only (#175).
2. **A separate `monitoring` namespace and deploy step.** It runs after the apps and cannot fail
   their deploy. Its credentials are not given to the app pods.
3. **Access** is a Cloudflare tunnel of its own, at `metrics.bitrate.me`, behind Cloudflare Access and
   Grafana's own login. A NetworkPolicy admits only that tunnel, so Access cannot be bypassed. The
   operator panel keeps its separate tunnel: a leaked token of one does not expose the other.
4. **Logs**: Grafana Alloy reads every pod of the `bitrate` namespace through the Kubernetes API. Loki
   stores them in the R2 bucket `bitrate-logs` for 30 days. Successful health checks are dropped,
   failed ones kept. Alloy removes Cloudflare Access tokens, and tokens and OAuth codes in URLs,
   before anything is stored.
5. **Metrics** stay on the server's disk for 30 days. Prometheus cannot write to R2 itself, and Thanos
   or Mimir is not justified for one server.
6. **Least privilege**: the Postgres exporter signs in with a `pg_monitor` role, Alloy may only read
   pod logs, and Prometheus may read kubelet metrics but not use `nodes/proxy`.

Grafana's alerts go to a staff Telegram group only, through a bot of its own.

## Consequences

- If the server dies, so does monitoring: metrics history is lost, and so are logs not yet uploaded
  (up to about two hours). Only a check from outside can report a full outage.
- Alloy follows one log stream per container, which uses inotify instances of the kubelet. The limit
  is raised on the server (`install-k3s.sh`).
- Grafana's host network panels show the exporter's pod; use the cAdvisor dashboard for traffic per
  service.

## Alternatives considered

- **Reading log files from the host**: no inotify use, but it needs a root agent with a host mount.
- **Sharing the operator panel's tunnel**: one token less to manage, but a leak of it would expose
  both the panel and Grafana.
- **Logs on the server's disk**: simpler, but lost together with the server.
