# Research: Environment-Only Configuration

## Decision 1: Use `@nestjs/config` as the only config mechanism
- **Decision**: Keep `ConfigModule.forRoot({ isGlobal: true })` and inject `ConfigService`; remove `config` (node-config).
- **Rationale**: `@nestjs/config` is already used by every module except `main.ts`, which is the only consumer of `config.get(...)`.
- **Alternatives**: dotenv directly (loses DI and validation hooks); keep node-config with env mapping file (still a second source).

## Decision 2: Validate with class-validator
- **Decision**: A `validate(config)` function using `plainToInstance` and `validateSync` over an `EnvironmentVariables` class, passed to `ConfigModule.forRoot({ validate })`.
- **Rationale**: `class-validator` is already a dependency; no new package. Errors list each offending property, satisfying FR-005.
- **Alternatives**: Joi (new dependency); zod (new dependency).

## Decision 3: Per-environment files and precedence
- **Decision**: `envFilePath: [`.env.${NODE_ENV}`, '.env']`. Real process env always wins over files; earlier files in the list win over later ones.
- **Rationale**: Replaces `development.yml`/`production.yml`; precedence matches FR-006/FR-007. Repo already has `.env` and `.env.production`.
- **Alternatives**: Single `.env` only (no per-env override).

## Decision 4: YAML key to variable mapping
| YAML key | Variable | Default |
|---|---|---|
| server.port | PORT | 3000 |
| db.type | DB_TYPE | postgres |
| db.port | DB_PORT | 5432 |
| db.env | DB_ENV (or NODE_ENV) | NODE_ENV |
| jwt.expiresIn | JWT_EXPIRES_IN | 3600 |
| redis.host | REDIS_HOST | localhost |
| redis.port | REDIS_PORT | 6379 |
| app.version | APP_VERSION | 1.0 |

Redis is not used anywhere in `src/`, so the variables are documented as optional.

## Decision 5: Existing inconsistencies to fix
- `.env.example` declares `DB_NAME` but `ormconfig.ts` reads `DB_DATABASE`. Standardize on one name (`DB_DATABASE`, the code's name) and accept the change in the example file.
- `main.ts` reads config at module load, before `ConfigModule` is ready; move reads inside `bootstrap()` via `app.get(ConfigService)`.
- Numeric values (`JWT_EXPIRES_IN`, ports) arrive as strings; coerce in the validation class so consumers get numbers.

## Decision 6: Required vs optional
- **Required**: `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `JWT_SECRET`.
- **Optional with default**: `PORT`, `NODE_ENV`, `DB_PORT`, `DB_TYPE`, `DB_SYNCHRONIZE`, `JWT_EXPIRES_IN`, `APP_VERSION`, Redis settings.
- **Required (social login)**: Google and Facebook credentials, because `AuthModule` registers both strategies eagerly and they call `getOrThrow` at construction.

All NEEDS CLARIFICATION items resolved.
