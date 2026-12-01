# Deploying Tekrem on Dokploy

Tekrem is a two-part app in one repo:

| Service | Path      | Stack                         | Container port |
| ------- | --------- | ----------------------------- | -------------- |
| `web`   | `client/` | TanStack Start (SSR) + Nitro  | 3000           |
| `api`   | `api/`    | NestJS + TypeORM + PostgreSQL | 3000           |
| `db`    | —         | PostgreSQL 16 (optional, off by default — see below) | 5432 (internal)|

**Database:** by default the stack connects to an **external Dokploy-managed Postgres**
(set `DB_HOST`/`DB_PASSWORD`/… in the environment). A bundled `db` service is included
but gated behind the `bundled-db` Compose profile; enable it only if you don't have a
separate database.

The client and API **must share one origin**: the browser calls `/api/v1`, and the
refresh-token cookie is scoped to `/api/v1/auth` with `SameSite=Lax`. The included
`docker-compose.yml` serves both under a single `DOMAIN` and routes `/api` to the API.

---

## Recommended: one Dokploy "Compose" project

1. **Create the app in Dokploy**
   - New project → **Compose**.
   - Source: this Git repository, branch `main`.
   - Compose path: `docker-compose.yml` (repo root).

2. **Set environment variables**
   - In the project's **Environment** tab, paste the variables from
     [`.env.example`](./.env.example) and fill in real values.
   - Required: `DOMAIN`, `APP_URL`, `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`,
     `DB_DATABASE`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `MAIL_FROM`.
   - `DB_*` come from your Dokploy Postgres connection string
     `postgresql://USER:PASSWORD@HOST:PORT/DATABASE` → `DB_USERNAME`, `DB_PASSWORD`,
     `DB_HOST`, `DB_PORT`, `DB_DATABASE`. The API and database must share the
     `dokploy-network` so the host name resolves.
   - Generate a secret: `openssl rand -hex 32`.

3. **Domain / TLS**
   - Point `DOMAIN`'s DNS A record at the Dokploy host.
   - The compose labels route via Dokploy's Traefik on the `websecure` entrypoint
     with the `letsencrypt` cert resolver (Dokploy's defaults). If your Dokploy uses
     a different cert-resolver name, update it in `docker-compose.yml`.

4. **Deploy.** Dokploy builds both images, starts Postgres, runs the API (which
   applies DB migrations on boot), then the web server.

5. Visit `https://<DOMAIN>` — the landing page. `https://<DOMAIN>/api/v1/health`
   should return the API health JSON.

### Alternative: two separate Dokploy "Application" services

If you prefer Dokploy's per-service Applications instead of Compose:

- **api** → Build type **Dockerfile**, context `api/`, Dockerfile `api/Dockerfile`.
  Add a database (Dokploy Postgres or the `db` service) and set the `DB_*` + other
  API env vars. Give it a domain/path so `/api` reaches it on the same host as the web app.
- **web** → Build type **Dockerfile**, context `client/`, Dockerfile `client/Dockerfile`.
  Set build arg `VITE_GOOGLE_CLIENT_ID` if you use Google sign-in.

You are then responsible for the Traefik rules that keep `/api` and the web app on
one host (the Compose file does this for you).

---

## How the build works

- **API** (`api/Dockerfile`): installs deps with Yarn 4, `nest build` → `dist/`.
  The runtime entrypoint ([`api/docker-entrypoint.sh`](./api/docker-entrypoint.sh))
  runs `typeorm migration:run` against the compiled data source, then starts
  `node dist/main`. Migrations are idempotent, so every boot is safe.
- **Web** (`client/Dockerfile`): the Lovable Vite preset defaults Nitro to a
  **Cloudflare** target; the Dockerfile overrides it with `SERVER_PRESET=node-server`
  so the build emits a plain Node server at `.output/server/index.mjs`.

## Notes & gotchas

- **Migrations** run automatically on API startup (not by the app itself). To run
  them manually: `docker compose exec api node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js`.
- **`DB_SYNCHRONIZE` stays `false`** in production — schema changes go through migrations.
- **`VITE_` values are baked in at build time.** Changing `GOOGLE_CLIENT_ID` (used as
  `VITE_GOOGLE_CLIENT_ID`) requires a rebuild of the web image.
- **Database TLS** is off by default (`DB_SSL=false`) because Postgres is on the
  internal Docker network. Set `DB_SSL=true` only for an external managed database.
- **Backups**: the Postgres data lives in the `tekrem-db-data` volume. Configure
  Dokploy's backup/volume features for it.

## Local smoke test (optional)

From the repo root, with a `.env` filled in (set `DOMAIN=localhost`) and the Traefik
labels ignored, you can build the images directly:

```bash
docker build -t tekrem-api ./api
docker build -t tekrem-web ./client
```

A full local run is easiest via Dokploy, since the compose file expects Dokploy's
external `dokploy-network`.
