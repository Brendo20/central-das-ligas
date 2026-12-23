#!/bin/sh
set -eu

echo "[portal] aguardando CMS em ${CMS_URL:-http://cms:3000} ..."

tentativa=0
until node -e "fetch((process.env.CMS_URL || 'http://cms:3000') + '/api/saude').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"; do
  tentativa=$((tentativa + 1))
  if [ "$tentativa" -ge 80 ]; then
    echo "[portal] CMS não respondeu a tempo. Abortando."
    exit 1
  fi
  sleep 3
done

echo "[portal] CMS respondeu. Gerando build estático..."
npm run build

echo "[portal] Servindo em 0.0.0.0:4321"
exec npm run preview -- --host 0.0.0.0 --port 4321
