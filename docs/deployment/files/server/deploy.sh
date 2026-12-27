#!/usr/bin/env bash
# Usage: deploy.sh <backend|frontend> <40-character commit SHA>
set -euo pipefail
cd /opt/pms

read -r service tag <<< "${SSH_ORIGINAL_COMMAND:-$*}"
[[ "$service" =~ ^(backend|frontend)$ ]] || { echo "Unknown service"; exit 1; }
[[ "$tag" =~ ^[0-9a-f]{40}$ ]] || { echo "Bad tag"; exit 1; }

# Only one deploy at a time.
exec 9> .deploy.lock
flock 9

key="${service^^}_TAG"
old="$(grep "^${key}=" .env | cut -d= -f2)"
set_tag() { sed -i "s/^${key}=.*/${key}=$1/" .env; }

migrate() {
  [[ "$service" == backend ]] || return 0
  docker compose run --rm -T backend \
    node node_modules/typeorm/cli.js migration:run -d dist/src/config/data-source.js
}

start() { docker compose up -d --wait --wait-timeout 120 "$service"; }

set_tag "$tag"
if docker compose pull "$service" && migrate && start; then
  docker image prune -af --filter "until=168h" > /dev/null
  echo "OK: $service is now $tag"
  exit 0
fi

echo "FAILED: going back to $old"
docker compose logs --tail 40 "$service" || true
set_tag "$old"
[[ "$old" == none ]] || start
exit 1
