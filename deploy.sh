#!/usr/bin/env bash
# Publica la landing y la API de edición en el VPS.
# Uso: ./deploy.sh
set -euo pipefail

HOST="${DEPLOY_HOST:-admin@217.77.13.71}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/zeus_vps}"
WEB="/var/www/intragravity/html"
API_DIR="/opt/intragravity"
SITE="https://intragravity.cyou"
SSH=(ssh -i "$KEY" "$HOST")

cd "$(dirname "$0")"

# 1. Sitio. data/ queda excluido: ahí viven las ediciones hechas con el lápiz y nunca se borra.
rsync -az --delete -e "ssh -i $KEY" \
  --exclude '.git*' --exclude '.DS_Store' --exclude '_preview' --exclude '__pycache__' \
  --exclude 'README.md' --exclude 'deploy.sh' --exclude 'api' --exclude 'data' \
  ./ "$HOST:$WEB/"

# 2. API (se anota si algo cambió, para reiniciarla solo en ese caso)
api_changes=$(rsync -az --itemize-changes -e "ssh -i $KEY" --exclude '__pycache__' api/ "$HOST:$API_DIR/" | grep -c '^<f' || true)

# 3. Primera vez: data/products.json se crea con los productos de main.js
seed=$(node -e '
  const src = require("fs").readFileSync("main.js", "utf8");
  const list = src.match(/const PRODUCTS = (\[[\s\S]*?\n\]);/)[1];
  process.stdout.write(JSON.stringify(eval(list), null, 2));
')
printf '%s\n' "$seed" | "${SSH[@]}" "mkdir -p $WEB/data/uploads && { [ -s $WEB/data/products.json ] || cat > $WEB/data/products.json; }"

# 4. Arranca la API si no está corriendo; la reinicia solo si su código cambió
#    (reiniciarla sin motivo cortaría una edición en curso)
restart=""
[ "$api_changes" -gt 0 ] && restart="&& sudo docker compose restart api >/dev/null 2>&1"
"${SSH[@]}" "cd $API_DIR && sudo docker compose up -d --quiet-pull >/dev/null 2>&1 $restart"

status=$(curl -s -o /dev/null -w '%{http_code}' "$SITE/")
echo "Publicado en $SITE (HTTP $status)"
