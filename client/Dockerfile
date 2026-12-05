# syntax=docker/dockerfile:1

# =========================================================================
# Tekrem web client (TanStack Start + Nitro) — production image
#
# The Lovable Vite preset defaults Nitro to the Cloudflare target. For a Node
# container we override it to the `node-server` preset via SERVER_PRESET at
# build time, which emits a self-contained Node server at
# .output/server/index.mjs that listens on $PORT (default 3000).
# =========================================================================

############################
# 1. Build stage
############################
FROM node:22-slim AS build
WORKDIR /app

RUN corepack enable && corepack prepare yarn@4.18.0 --activate

COPY package.json yarn.lock .yarnrc.yml ./
RUN yarn install --immutable

COPY . .

# Build a Node server bundle instead of the Cloudflare worker.
ENV SERVER_PRESET=node-server
ENV NITRO_PRESET=node-server

# VITE_* values are inlined at build time, so they must be passed as build args
# (Dokploy: set these as Build-time variables / build args, not runtime env).
#
# VITE_API_BASE_URL:
#   - Leave empty for the same-origin setup (client talks to /api/v1; a reverse
#     proxy routes /api -> the API service, see docker-compose.yml).
#   - Set to the API's own domain when it has one, e.g.
#     https://api.tekreminnovations.com/api/v1
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ARG VITE_GOOGLE_CLIENT_ID=""
ENV VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}

RUN yarn build

############################
# 2. Runtime stage
############################
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

RUN groupadd --system app && useradd --system --gid app --home /app app

# The Nitro node-server output bundles its own dependencies — no node_modules needed.
COPY --from=build /app/.output ./.output
RUN chown -R app:app /app

USER app
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/').then(()=>process.exit(0)).catch(()=>process.exit(1))"

CMD ["node", ".output/server/index.mjs"]
