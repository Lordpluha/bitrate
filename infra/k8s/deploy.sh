#!/usr/bin/env bash
# Deploys the production overlay to the k3s cluster on this server, in the compose stack's order:
# data layer, then migrations, then the apps — a failed migration leaves the running apps alone.
#
#   task prod:k8s:deploy          (the deploy workflow, DEPLOY_RUNTIME=k8s)
#   bash infra/k8s/deploy.sh --data   data layer only: the cutover restores the database here
#
# Runs from ~/bitrate, next to the .env the deploy workflow renders (the same file the compose
# stack reads). Its values become the `bitrate-env` Secret; IMAGE_TAG picks the release images.
set -euo pipefail
trap 'echo "k8s-deploy: failed at line $LINENO" >&2' ERR

MODE="${1:-full}"
case "$MODE" in full|--data) ;; *) echo "usage: $0 [--data]" >&2; exit 2 ;; esac

cd "$(dirname "$0")/../.."
ENV_FILE=.env
NS=bitrate
export KUBECONFIG="${KUBECONFIG:-$HOME/.kube/config}"

[ -f "$ENV_FILE" ] || { echo "$PWD/$ENV_FILE not found: the deploy workflow renders it" >&2; exit 1; }
env_value() { { grep -E "^$1=" "$ENV_FILE" || true; } | tail -1 | cut -d= -f2-; }
IMAGE_TAG="$(env_value IMAGE_TAG)"
[ -n "$IMAGE_TAG" ] || { echo "IMAGE_TAG missing from $ENV_FILE" >&2; exit 1; }
command -v kubectl >/dev/null || { echo "kubectl not found: run infra/k8s/install-k3s.sh first" >&2; exit 1; }
kubectl get --raw /readyz >/dev/null || { echo "the cluster API is not ready" >&2; exit 1; }

# How far notifications-service is switched on (infra/k8s/README.md, "Notifications service").
OVERLAY=prod
NOTIFICATIONS="$(env_value NOTIFICATIONS_SERVICE)"
case "$NOTIFICATIONS" in
  "" | off) NOTIFICATIONS=off ;;
  idle | write | live)
    OVERLAY=prod-notifications
    for name in RABBITMQ_PASSWORD NOTIFICATIONS_POSTGRES_PASSWORD; do
      # Both end up inside connection URLs.
      [[ "$(env_value "$name")" =~ ^[A-Za-z0-9]{16,}$ ]] \
        || { echo "NOTIFICATIONS_SERVICE=$NOTIFICATIONS needs $name: letters and digits, at least 16" >&2; exit 1; }
    done
    ;;
  *) echo "NOTIFICATIONS_SERVICE must be off, idle, write or live, not '$NOTIFICATIONS'" >&2; exit 1 ;;
esac

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
chmod 700 "$WORK"

echo "== Secrets"
kubectl create namespace "$NS" --dry-run=client -o yaml | kubectl apply -f - >/dev/null
# Monitoring's own credentials stay out of the app pods.
grep -vE '^(GRAFANA_|LOGS_S3_|TELEGRAM_STAFF_)' "$ENV_FILE" > "$WORK/app.env"
# The API publishes notification events instead of handling them once it knows the broker.
case "$NOTIFICATIONS" in
  write | live) echo "RABBITMQ_URL=amqp://bitrate:$(env_value RABBITMQ_PASSWORD)@rabbitmq:5672/bitrate" >> "$WORK/app.env" ;;
esac
kubectl -n "$NS" create secret generic bitrate-env --from-env-file="$WORK/app.env" \
  --dry-run=client -o yaml | kubectl apply -f -
# The backup CronJobs get only the backup settings, never the app's credentials.
if [ -n "$(env_value RESTIC_PASSWORD)" ]; then
  {
    grep -E '^(BACKUP_S3_[A-Z_]+|RESTIC_PASSWORD)=' "$ENV_FILE"
    [ -n "$(env_value BACKUP_S3_BUCKET)" ] || echo "BACKUP_S3_BUCKET=bitrate-backups"
    echo "BACKUP_S3_PROVIDER=Cloudflare"
  } > "$WORK/backup.env"
  kubectl -n "$NS" create secret generic backup-env --from-env-file="$WORK/backup.env" \
    --dry-run=client -o yaml | kubectl apply -f -
else
  echo "warning: backups are not configured (BACKUP_S3_* and RESTIC_PASSWORD); the backup CronJobs will fail" >&2
fi

echo "== Render at $IMAGE_TAG"
kubectl kustomize "infra/k8s/overlays/$OVERLAY" \
  | sed -E "s#(ghcr\.io/lordpluha/bitrate/(api|web-player|web-artists|admin|docs|storybook|notifications-service)):[^[:space:]\"']+#\1:${IMAGE_TAG}#g" \
  > "$WORK/all.yaml"
# Split by kind: Deployments are the apps, the Job is the migration, the rest is the data layer.
awk -v data="$WORK/data.yaml" -v migrate="$WORK/migrate.yaml" -v apps="$WORK/apps.yaml" '
  function flush() {
    if (doc == "") return
    out = data
    if (doc ~ /(^|\n)kind: Deployment\n/) out = apps
    else if (doc ~ /(^|\n)kind: Job\n/) out = migrate
    printf "%s---\n", doc >> out
    doc = ""
  }
  /^---$/ { flush(); next }
  { doc = doc $0 "\n" }
  END { flush() }
' "$WORK/all.yaml"
for part in data migrate apps; do
  [ -s "$WORK/$part.yaml" ] || { echo "rendered manifests have no $part objects" >&2; exit 1; }
done

echo "== Data layer"
kubectl apply -f "$WORK/data.yaml"
kubectl -n "$NS" rollout status statefulset/postgres --timeout=300s
if [ "$NOTIFICATIONS" != off ]; then
  kubectl -n "$NS" rollout status statefulset/postgres-notifications --timeout=300s
  kubectl -n "$NS" rollout status statefulset/rabbitmq --timeout=300s
fi
# The edge sends /me/notifications to the service only while this ConfigMap exists.
if [ "$NOTIFICATIONS" = live ]; then
  kubectl -n "$NS" create configmap nginx-services --from-file=infra/nginx/services \
    --dry-run=client -o yaml | kubectl apply -f -
else
  kubectl -n "$NS" delete configmap nginx-services --ignore-not-found
fi

if [ "$MODE" = "--data" ]; then
  echo "Data layer is up. Restore the database now, then run the full deploy."
  exit 0
fi

echo "== Migrations"
# A Job's pod template is immutable: each deploy replaces the previous run.
jobs=(migrate)
[ "$NOTIFICATIONS" = off ] || jobs+=(migrate-notifications)
kubectl -n "$NS" delete job "${jobs[@]}" --ignore-not-found --wait=true
kubectl apply -f "$WORK/migrate.yaml"
for job in "${jobs[@]}"; do
  for _ in $(seq 1 120); do
    succeeded="$(kubectl -n "$NS" get job "$job" -o jsonpath='{.status.succeeded}')"
    failed="$(kubectl -n "$NS" get job "$job" -o jsonpath='{.status.conditions[?(@.type=="Failed")].status}')"
    [ "$succeeded" = 1 ] && break
    if [ "$failed" = True ]; then
      kubectl -n "$NS" logs "job/$job" --all-containers --tail=50 >&2 || true
      echo "$job failed: the apps were not touched" >&2
      exit 1
    fi
    sleep 5
  done
  [ "$succeeded" = 1 ] || { echo "$job did not finish in 10 minutes: the apps were not touched" >&2; exit 1; }
  kubectl -n "$NS" logs "job/$job" -c migrate --tail=3 || true
done

echo "== Apps"
kubectl apply -f "$WORK/apps.yaml"
# envFrom is read at pod start only: a changed .env needs new pods even when no image changed.
env_sha="$(sha256sum "$ENV_FILE" | cut -c1-16)"
previous="$(kubectl get namespace "$NS" -o jsonpath='{.metadata.annotations.bitrate\.me/env-sha}')"
if [ "$env_sha" != "$previous" ]; then
  echo "configuration changed: restarting every Deployment"
  kubectl -n "$NS" rollout restart deployment
  kubectl annotate namespace "$NS" "bitrate.me/env-sha=$env_sha" --overwrite >/dev/null
fi
# The worker finishes an active transcode before it stops (terminationGracePeriodSeconds 660).
for deploy in $(kubectl -n "$NS" get deployment -o name); do
  kubectl -n "$NS" rollout status "$deploy" --timeout=900s
done
kubectl -n "$NS" get pods
echo "Deployed $IMAGE_TAG."

echo "== Monitoring"
# Never fails the deploy: the apps above are already live.
timeout 300 bash infra/k8s/monitoring/deploy.sh \
  || echo "::warning::Monitoring did not deploy; the apps are fine. On the server: bash infra/k8s/monitoring/deploy.sh"
