#!/usr/bin/env bash
# Installs single-node k3s for production. Run once, as root, on the server:
#
#   sudo bash infra/k8s/install-k3s.sh <deploy-user>      (default: bitrate)
#
# Traefik is disabled: the nginx edge (infra/k8s/overlays/prod/edge.yaml) takes 80/443 through
# k3s's own service load balancer, which stays on. While the compose stack still holds 80/443,
# that load balancer just waits; installing ahead of the cutover is safe and costs ~0.5 GB RAM.
# The version is pinned; the installer verifies the binary's checksum before installing it.
set -euo pipefail

K3S_VERSION="v1.35.5+k3s1"
DEPLOY_USER="${1:-bitrate}"
[ "$(id -u)" = 0 ] || { echo "run as root: sudo bash $0 $DEPLOY_USER" >&2; exit 1; }
id "$DEPLOY_USER" >/dev/null 2>&1 || { echo "user $DEPLOY_USER does not exist" >&2; exit 1; }
HOME_DIR="$(getent passwd "$DEPLOY_USER" | cut -d: -f6)"

# The kubelet uses one inotify instance per log stream it follows (monitoring reads every pod's
# log); the default of 128 for all of root's processes is easy to run out of.
echo 'fs.inotify.max_user_instances = 1024' > /etc/sysctl.d/60-bitrate-inotify.conf
sysctl --quiet --load=/etc/sysctl.d/60-bitrate-inotify.conf

curl -sfL https://get.k3s.io | INSTALL_K3S_VERSION="$K3S_VERSION" \
  INSTALL_K3S_EXEC="server --disable=traefik --write-kubeconfig-mode=600 --secrets-encryption" sh -

# The deploy user's own kubeconfig: k3s's copy stays root-only.
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$HOME_DIR/.kube"
install -m 600 -o "$DEPLOY_USER" -g "$DEPLOY_USER" /etc/rancher/k3s/k3s.yaml "$HOME_DIR/.kube/config"

until k3s kubectl get --raw /readyz >/dev/null 2>&1; do sleep 2; done
k3s kubectl get nodes
echo "k3s $K3S_VERSION is ready. $DEPLOY_USER uses $HOME_DIR/.kube/config."
