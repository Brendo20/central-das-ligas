#!/bin/sh
set -eu

echo "[portal] Servindo SSR em ${HOST:-0.0.0.0}:${PORT:-4321}"
exec node ./dist/server/entry.mjs
