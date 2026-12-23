#!/usr/bin/env sh
# Atualiza a homologação: puxa o código e recria os containers.
# Uso na VM:  sh deploy/atualizar-homolog.sh
set -eu

cd "$(dirname "$0")/.."

if [ ! -f .env.homolog ]; then
  echo "Arquivo .env.homolog não encontrado. Copie .env.homolog.example e preencha."
  exit 1
fi

echo "[deploy] atualizando código..."
git pull --ff-only

echo "[deploy] reconstruindo e subindo containers..."
docker compose -f docker-compose.homolog.yml --env-file .env.homolog up -d --build

echo "[deploy] estado dos serviços:"
docker compose -f docker-compose.homolog.yml --env-file .env.homolog ps
