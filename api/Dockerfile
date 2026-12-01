# syntax=docker/dockerfile:1

# =========================================================================
# Tekrem API (NestJS) — production image
# Build: compile TypeScript -> dist. Runtime: run migrations, then node dist/main.
# =========================================================================

############################
# 1. Build stage
############################
FROM node:22-slim AS build
WORKDIR /app

# Toolchain for native modules (bcrypt).
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

# Yarn 4 (Berry) via Corepack — matches the version that wrote .yarnrc.yml / yarn.lock.
RUN corepack enable && corepack prepare yarn@4.18.0 --activate

# Install dependencies first (layer cached until the lockfile changes).
COPY package.json yarn.lock .yarnrc.yml ./
RUN yarn install --immutable

# Compile.
COPY . .
RUN yarn build

############################
# 2. Runtime stage
############################
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Run as a non-root user.
RUN groupadd --system app && useradd --system --gid app --home /app app

# Bring over installed deps (typeorm CLI + pg are needed to run migrations),
# the compiled output, the manifest, and the entrypoint.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh && chown -R app:app /app

USER app
EXPOSE 3000

# Uses the app's own health route (GET /api/v1/health).
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "dist/main"]
