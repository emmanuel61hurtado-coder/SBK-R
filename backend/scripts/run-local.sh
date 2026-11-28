#!/usr/bin/env bash
# Arranca el servidor en este computador (perfil dev) con un PostgreSQL propio, sin tocar otras bases.
# Uso (Git Bash, desde backend/):  ./scripts/run-local.sh
# Los datos quedan en backend/target/pgdata y los códigos de correo aparecen en la consola.
set -euo pipefail

PG_BIN="${PG_BIN:-/c/Program Files/PostgreSQL/16/bin}"
PORT="${PG_PORT:-55433}"
DATA="$(pwd)/target/pgdata"

mvn -B -q -DskipTests package

if [ ! -f "$DATA/PG_VERSION" ]; then
  mkdir -p target
  "$PG_BIN/initdb" -D "$DATA" -U sbkr -A trust -E UTF8 --locale=C >/dev/null
  NEW=1
fi
"$PG_BIN/pg_ctl" -D "$DATA" -o "-p $PORT -h 127.0.0.1" -l "$DATA.log" -w start >/dev/null
trap '"$PG_BIN/pg_ctl" -D "$DATA" -m fast stop >/dev/null' EXIT
[ -z "${NEW:-}" ] || "$PG_BIN/createdb" -h 127.0.0.1 -p "$PORT" -U sbkr sbkr

SBKR_DB_URL="jdbc:postgresql://127.0.0.1:$PORT/sbkr" SBKR_DB_USER=sbkr SBKR_DB_PASSWORD= \
  java -jar target/sbkr-api-*.jar --spring.profiles.active=dev --server.address=127.0.0.1
