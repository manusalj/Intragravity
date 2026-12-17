#!/usr/bin/env bash
# Publica la landing en el VPS.
# Uso: ./deploy.sh
set -euo pipefail

HOST="${DEPLOY_HOST:-admin@217.77.13.71}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/zeus_vps}"
WEB="/var/www/intragravity/html"
SITE="https://intragravity.com"
SSH=(ssh -i "$KEY" "$HOST")

cd "$(dirname "$0")"

# 1. Sitio. data/ queda excluido: ahí vive la lista de productos del servidor y nunca se borra.
rsync -az --delete -e "ssh -i $KEY" \
  --exclude '.git*' --exclude '.DS_Store' --exclude '_preview' --exclude '__pycache__' \
  --exclude 'README.md' --exclude 'deploy.sh' --exclude 'api' --exclude 'data' \
  ./ "$HOST:$WEB/"

# 2. Primera vez: data/products.json se crea con los productos de main.js
seed=$(node -e '
  const src = require("fs").readFileSync("main.js", "utf8");
  const list = src.match(/const PRODUCTS = (\[[\s\S]*?\n\]);/)[1];
  process.stdout.write(JSON.stringify(eval(list), null, 2));
')
printf '%s\n' "$seed" | "${SSH[@]}" "mkdir -p $WEB/data/uploads && { [ -s $WEB/data/products.json ] || cat > $WEB/data/products.json; }"

status=$(curl -s -o /dev/null -w '%{http_code}' "$SITE/")
echo "Publicado en $SITE (HTTP $status)"
