#!/usr/bin/env bash
# Ejecuta las pruebas contra un PostgreSQL temporal, sin tocar las bases ya existentes ni pedir contraseñas.
# Uso (Git Bash, desde backend/):  ./scripts/test-local.sh [argumentos de mvn]
set -euo pipefail

PG_BIN="${PG_BIN:-/c/Program Files/PostgreSQL/16/bin}"
PORT="${PG_PORT:-55432}"
DATA="$(mktemp -d)/pgdata"

"$PG_BIN/initdb" -D "$DATA" -U sbkr -A trust -E UTF8 --locale=C >/dev/null
# Solo escucha en este computador.
"$PG_BIN/pg_ctl" -D "$DATA" -o "-p $PORT -h 127.0.0.1" -l "$DATA.log" -w start >/dev/null
trap '"$PG_BIN/pg_ctl" -D "$DATA" -m fast stop >/dev/null; rm -rf "$(dirname "$DATA")"' EXIT
"$PG_BIN/createdb" -h 127.0.0.1 -p "$PORT" -U sbkr sbkr_test

SBKR_DB_URL="jdbc:postgresql://127.0.0.1:$PORT/sbkr_test" SBKR_DB_USER=sbkr SBKR_DB_PASSWORD= mvn -B "$@" verify
