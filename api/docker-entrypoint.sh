#!/bin/sh
# Runs pending TypeORM migrations against the compiled data source, then starts the API.
# Migrations are NOT run automatically by the app (ormconfig: migrationsRun=false), so they
# must run here on every boot. `migration:run` is idempotent — already-applied migrations
# are skipped via the `migrations` table.
#
# The database may not accept connections the instant this container starts (e.g. a managed
# Dokploy Postgres still warming up), so migrations are retried a few times before giving up.
set -e

MAX_ATTEMPTS="${MIGRATION_MAX_ATTEMPTS:-10}"
SLEEP_SECONDS="${MIGRATION_RETRY_SLEEP:-3}"

attempt=1
until node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js; do
  if [ "$attempt" -ge "$MAX_ATTEMPTS" ]; then
    echo "[entrypoint] Migrations failed after ${attempt} attempts. Exiting."
    exit 1
  fi
  echo "[entrypoint] Migration attempt ${attempt}/${MAX_ATTEMPTS} failed (DB not ready?). Retrying in ${SLEEP_SECONDS}s..."
  attempt=$((attempt + 1))
  sleep "$SLEEP_SECONDS"
done

echo "[entrypoint] Migrations complete. Starting API..."
exec "$@"
