#!/usr/bin/env bash
set -euo pipefail
cd /opt/pms
mkdir -p backups
file="backups/pms-$(date +%F-%H%M).dump"
docker compose exec -T db pg_dump -U pms -Fc pms_prod > "$file"
find backups -name '*.dump' -mtime +7 -delete
echo "Saved $file"
