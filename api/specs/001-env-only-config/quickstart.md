# Quickstart: Validating Environment-Only Configuration

Prerequisites: Node.js, dependencies installed, a reachable PostgreSQL instance.

1. **Setup**: copy `.env.example` to `.env` and fill the required variables (see [contracts/env-variables.md](contracts/env-variables.md)).
2. **No YAML**: confirm the root `config/` directory does not exist and `config` is absent from `package.json`.
3. **Boot**: `yarn start:dev`. Expected: app listens on `PORT` and logs the environment.
4. **Override**: `PORT=4100 yarn start:dev`. Expected: listens on 4100 even if `.env` says otherwise.
5. **Per-environment**: `NODE_ENV=production yarn start:prod` with `.env.production` present. Expected: production values used.
6. **Missing variable**: remove `JWT_SECRET` and start. Expected: exit before listening, message names `JWT_SECRET`.
7. **Invalid variable**: set `PORT=abc`. Expected: exit with message naming `PORT`.
8. **Tests**: `yarn test` and `yarn test:e2e` pass with no YAML files present.

Data rules: [data-model.md](data-model.md).
