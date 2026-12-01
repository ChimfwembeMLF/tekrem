# Deploying Tekrem on Dokploy

Tekrem is two apps in one repo, fronted by an nginx reverse proxy so everything
is served on **one origin** (same-origin is required: the client calls `/api/v1`
and the refresh cookie is scoped to `/api/v1/auth` with `SameSite=Lax`).

| Service   | Role                                   | Port | Exposure                    |
| --------- | -------------------------------------- | ---- | --------------------------- |
| `nginx`   | Public entrypoint, same-origin routing | 80   | Domain assigned in Dokploy  |
| `web`     | TanStack Start SSR server              | 3000 | internal                    |
| `api`     | NestJS + TypeORM                       | 3000 | internal (+ db network)     |
| `db`      | PostgreSQL 16 (optional, off by default) | 5432 | internal                  |

```
browser ──► Dokploy Traefik (TLS) ──► nginx ─┬─ /api/*  ──► api  (/api/v1, /api/docs)
                                             └─ /*      ──► web  (SSR)
```

**Database:** defaults to an **external Dokploy-managed Postgres** (set `DB_HOST`
etc.). A bundled `db` service is included behind the `bundled-db` profile for when
you don't have a separate database.

---

## Deploy (Compose)

1. **Create the app:** Dokploy → new **Compose** project → this repo, branch `main`,
   Compose path `./docker-compose.yml`.

2. **Environment:** paste the variables from [`.env.example`](./.env.example) into the
   project's **Environment** tab and fill in real values. Required: `APP_URL`,
   `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `JWT_SECRET`,
   `GOOGLE_CLIENT_ID`, `MAIL_FROM`. The `DB_*` come from your Postgres connection
   string `postgresql://USER:PASSWORD@HOST:PORT/DATABASE`.

3. **Domain + TLS (this is the important part):** after the first deploy, open the
   stack → the **`nginx`** service → **Domains** → add your domain with
   **Container Port `80`** and **HTTPS enabled** (Let's Encrypt). Dokploy injects the
   Traefik labels and manages the certificate — the compose file deliberately has no
   Traefik labels of its own.
   - This stack serves the apex `tekreminnovations.com` (the landing page is the homepage).
   - `APP_URL` must equal that domain (`https://tekreminnovations.com`).

4. **Cloudflare:** if the domain is proxied (orange cloud), set the Cloudflare
   **SSL/TLS mode to Full (strict)**. Let's Encrypt's HTTP-01 challenge can't complete
   while proxied, so either:
   - set the record to **DNS-only (grey cloud)** until the certificate issues, then
     re-enable the proxy; **or**
   - install a **Cloudflare Origin Certificate** on the Dokploy server.
   Do **not** use Cloudflare **Flexible** (it speaks plain HTTP to the origin).

5. **Deploy.** The API runs DB migrations on boot (with retry), then nginx comes up.

### Verify

```bash
curl -s https://<your-domain>/api/v1/health      # API health JSON
# open https://<your-domain>/                     # landing page
# open https://<your-domain>/api/docs             # Swagger UI
```

---

## Migrations

Migrations run automatically on API startup (`RUN_MIGRATIONS=true`, idempotent). To
run them out-of-band instead, set `RUN_MIGRATIONS=false` and run the one-off profile:

```bash
docker compose --profile migrate run --rm migrate
```

## Troubleshooting a 502

A 502 means Traefik/Cloudflare reached the stack but got no valid response:

```bash
docker ps --format 'table {{.Names}}\t{{.Status}}' | grep -i tekrem
docker logs <stack>-nginx-1 --tail 50
docker logs <stack>-web-1   --tail 50
docker logs <stack>-api-1   --tail 50
```

- `nginx` up but 502 → `web`/`api` crashed or not resolvable. Check their logs.
- `api` restart-looping → almost always a missing/invalid env var; the log prints
  `Invalid environment configuration (...)` naming the field (often `GOOGLE_CLIENT_ID`,
  `JWT_SECRET`, `MAIL_FROM`, or a `DB_*`).
- 502 from Cloudflare specifically → see the Cloudflare TLS notes in step 4.

## Notes

- **`VITE_` values are baked in at build time.** Changing `GOOGLE_CLIENT_ID` (used as
  `VITE_GOOGLE_CLIENT_ID`) requires rebuilding the web image.
- **`GOOGLE_CLIENT_ID` is required** by the API's config validation — set a non-empty
  value (and add `APP_URL` to the client's Authorized JavaScript origins in Google Cloud).
- **`DB_SYNCHRONIZE` stays `false`** — schema changes go through migrations.
- **Backups:** when using the bundled `db`, data lives in the `tekrem-db-data` volume.
