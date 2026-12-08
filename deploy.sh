#!/usr/bin/env bash
# Publica la landing en el VPS (Caddy la sirve directo desde esta carpeta).
# Uso: ./deploy.sh
set -euo pipefail

HOST="${DEPLOY_HOST:-admin@217.77.13.71}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/zeus_vps}"
DEST="/var/www/intragravity/html/"
SITE="https://intragravity.cyou"

cd "$(dirname "$0")"

rsync -az --delete \
  -e "ssh -i $KEY" \
  --exclude '.git*' --exclude '.DS_Store' --exclude '_preview' \
  --exclude 'README.md' --exclude 'deploy.sh' \
  ./ "$HOST:$DEST"

status=$(curl -s -o /dev/null -w '%{http_code}' "$SITE/")
echo "Publicado en $SITE (HTTP $status)"
