#!/usr/bin/env bash
# Deploys production monitoring (ADR-0082). infra/k8s/deploy.sh runs it after the apps; on the
# server it also runs alone: bash infra/k8s/monitoring/deploy.sh
# Does nothing until the monitoring settings are in ~/bitrate/.env.
set -euo pipefail

cd "$(dirname "$0")/../../.."
ENV_FILE="${ENV_FILE:-.env}"
NS=monitoring
export KUBECONFIG="${KUBECONFIG:-$HOME/.kube/config}"
env_value() { { grep -E "^$1=" "$ENV_FILE" || true; } | tail -1 | cut -d= -f2-; }

missing=()
for name in METRICS_TOKEN GRAFANA_ADMIN_PASSWORD GRAFANA_TUNNEL_TOKEN LOGS_S3_ENDPOINT LOGS_S3_ACCESS_KEY LOGS_S3_SECRET_KEY; do
  [ -n "$(env_value "$name")" ] || missing+=("$name")
done
if [ ${#missing[@]} -gt 0 ]; then
  echo "monitoring is not configured, skipping it. Missing: ${missing[*]}"
  exit 0
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
chmod 700 "$WORK"

kubectl apply -f infra/k8s/monitoring/namespace.yaml

# The Postgres exporter signs in as a read-only role. Its password is made here once and kept in
# the Secret, so nobody has to manage it.
db_password="$(kubectl -n "$NS" get secret monitoring-env --ignore-not-found \
  -o jsonpath='{.data.METRICS_DB_PASSWORD}' | base64 -d)"
[ -n "$db_password" ] || db_password="$(openssl rand -hex 24)"
kubectl -n bitrate exec -i postgres-0 -- \
  sh -c 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'metrics') THEN CREATE ROLE metrics; END IF;
END \$\$;
ALTER ROLE metrics LOGIN CONNECTION LIMIT 5 PASSWORD '$db_password';
GRANT pg_monitor TO metrics;
SQL

bucket="$(env_value LOGS_S3_BUCKET)"
bot_token="$(env_value TELEGRAM_STAFF_BOT_TOKEN)"
chat_id="$(env_value TELEGRAM_STAFF_CHAT_ID)"
[ -n "$bot_token" ] && [ -n "$chat_id" ] || echo "TELEGRAM_STAFF_BOT_TOKEN or TELEGRAM_STAFF_CHAT_ID is not set: alerts will not be delivered"
{
  grep -E '^(METRICS_TOKEN|GRAFANA_ADMIN_PASSWORD|GRAFANA_TUNNEL_TOKEN|REDIS_PASSWORD|LOGS_S3_(ENDPOINT|ACCESS_KEY|SECRET_KEY))=' "$ENV_FILE"
  echo "LOGS_S3_BUCKET=${bucket:-bitrate-logs}"
  echo "GRAFANA_URL=https://metrics.$(env_value DOMAIN)"
  # Grafana does not start with an empty Telegram contact point.
  echo "TELEGRAM_STAFF_BOT_TOKEN=${bot_token:-unset}"
  echo "TELEGRAM_STAFF_CHAT_ID=${chat_id:-0}"
  echo "METRICS_DB_PASSWORD=$db_password"
  echo "METRICS_DB_URI=postgres.bitrate.svc.cluster.local:5432/$(env_value POSTGRES_DB)?sslmode=disable"
} > "$WORK/monitoring.env"
kubectl -n "$NS" create secret generic monitoring-env --from-env-file="$WORK/monitoring.env" \
  --dry-run=client -o yaml | kubectl apply -f -

# Server-side: the dashboards are too large for the annotation a client-side apply keeps.
kubectl apply --server-side --force-conflicts -k infra/k8s/monitoring

# Secret values are read at pod start only.
env_sha="$(sha256sum "$WORK/monitoring.env" | cut -c1-16)"
previous="$(kubectl get namespace "$NS" -o jsonpath='{.metadata.annotations.bitrate\.me/env-sha}')"
if [ "$env_sha" != "$previous" ]; then
  kubectl -n "$NS" rollout restart deployment
  kubectl annotate namespace "$NS" "bitrate.me/env-sha=$env_sha" --overwrite >/dev/null
fi
for workload in $(kubectl -n "$NS" get deployment,daemonset -o name); do
  kubectl -n "$NS" rollout status "$workload" --timeout=180s
done
echo "Monitoring is up."
