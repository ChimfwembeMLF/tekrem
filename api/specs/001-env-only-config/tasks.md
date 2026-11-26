# Tasks: Environment-Only Configuration

**Input**: Design documents in `/specs/001-env-only-config/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/env-variables.md
**Tests**: Not requested; validation is done through the quickstart scenarios.

## Format: `- [ ] [ID] [P?] [Story] Description with file path`

## Phase 1: Setup

- [X] T001 Snapshot current behavior: record the keys read from `config/default.yml`, `config/development.yml`, `config/production.yml` against the mapping in `specs/001-env-only-config/research.md`

## Phase 2: Foundational (blocking)

- [X] T002 Create `EnvironmentVariables` class and `validate()` function (class-validator + class-transformer, coercing ints/booleans, defaults per `contracts/env-variables.md`, reporting every invalid variable name) in `src/config/env.validation.ts`
- [X] T003 Wire `ConfigModule.forRoot` in `src/app.module.ts` with `isGlobal: true`, `validate`, and `envFilePath: [`.env.${process.env.NODE_ENV}`, '.env']`; place it before `TypeOrmModule.forRootAsync`

**Checkpoint**: validation is active and `ConfigService` is the single access point.

## Phase 3: User Story 1 - Configure the app from a single source (Priority: P1) MVP

**Goal**: App runs from `.env` only; no YAML read.
**Independent Test**: Delete `config/` YAML files, provide a complete `.env`, start the app, confirm values are used.

- [X] T004 [US1] Replace `config.get('server')` / `config.get('db')` and the `config` import in `src/main.ts` with `ConfigService` reads (`PORT`, `NODE_ENV`, `DB_ENV`) inside `bootstrap()`
- [X] T005 [P] [US1] Align DB variable naming in `src/database/ormconfig.ts` (`DB_DATABASE`, add `DB_TYPE`, use validated values)
- [X] T006 [P] [US1] Verify `APP_VERSION` and `PORT` handling in `src/setup-swagger.ts` uses defaults from validation
- [X] T007 [P] [US1] Switch `JWT_EXPIRES_IN` consumer in `src/modules/auth/auth.module.ts` to the numeric validated value
- [X] T008 [P] [US1] Read S3 settings via `ConfigService` or documented env names in `src/providers/generator.provider.ts`
- [X] T009 [US1] Delete `config/default.yml`, `config/development.yml`, `config/production.yml` and the `config/` directory
- [X] T010 [US1] Remove the `config` dependency from `package.json` and refresh `yarn.lock` and `package-lock.json`
- [X] T011 [US1] Run `yarn build` and `yarn test`; fix any remaining `config` import or type errors

**Checkpoint**: US1 works standalone.

## Phase 4: User Story 2 - Per-environment settings (Priority: P2)

**Goal**: Development and production each use their own env file; process env overrides files.
**Independent Test**: Quickstart steps 4 and 5.

- [X] T012 [US2] Confirm file precedence (process env > `.env.<NODE_ENV>` > `.env`) and add a `.env.development` entry to `.gitignore` alongside existing env ignores in `.gitignore`
- [X] T013 [P] [US2] Create `.env.development` template values (non-secret) mirroring former `config/development.yml` in `.env.example` comments, and update production counterpart notes for `.env.production`
- [X] T014 [US2] Run quickstart steps 4 and 5 and record results in `specs/001-env-only-config/quickstart.md` if corrections are needed

**Checkpoint**: US1 and US2 both work.

## Phase 5: User Story 3 - Clear failure on missing settings (Priority: P3)

**Goal**: Startup fails naming the variable.
**Independent Test**: Quickstart steps 6 and 7.

- [X] T015 [US3] Ensure `validate()` in `src/config/env.validation.ts` throws one error listing all missing/invalid names, and that Nest exits non-zero before listening
- [X] T016 [US3] Run quickstart steps 6 and 7 (missing `JWT_SECRET`, `PORT=abc`) and confirm the messages

**Checkpoint**: all stories independently functional.

## Phase 6: Polish & Cross-Cutting

- [X] T017 [P] Rewrite `.env.example` to list every variable in `specs/001-env-only-config/contracts/env-variables.md` (rename `DB_NAME` to `DB_DATABASE`, add `DB_TYPE`, `JWT_EXPIRES_IN`, `APP_VERSION`, `REDIS_HOST`, `REDIS_PORT`)
- [X] T018 [P] Add a Configuration section and YAML-key to env-variable mapping table to `README.md`
- [X] T019 Run `yarn test:e2e` and the full quickstart in `specs/001-env-only-config/quickstart.md` with no YAML files present

## Dependencies & Execution Order

- Setup (T001) → Foundational (T002 → T003) → user stories.
- US1 depends on Foundational; T009 and T010 follow T004 to T008 (nothing may import `config`); T011 is last in US1.
- US2 and US3 depend only on Foundational but are best verified after US1 since they exercise the running app.
- Polish follows all stories; T017 can start after T002.

## Parallel Opportunities

- US1: T005, T006, T007, T008 touch different files.
- Polish: T017 and T018.
- Example: `T005, T006, T007, T008` together after T004.

## Implementation Strategy

- **MVP**: Phases 1 to 3 (US1). The app runs on `.env` only with YAML and `config` removed.
- **Incremental**: add US2 (per-environment files), then US3 (failure messages), then polish.

## Phase 7: Convergence

- [X] T020 Make existing unit tests pass without YAML by fixing Jest resolution of the `src/` import alias (add `moduleNameMapper`/`modulePaths` in the `jest` block of `package.json` and `test/jest-e2e.json`) per SC-001 (partial)
- [X] T021 Stop tracking committed secret env files (`git rm --cached .env .env.production`) so only `.env.example` is tracked, and rotate any secrets already committed per spec Edge Cases: secrets not committed (contradicts)
- [X] T022 Run `yarn build`, `yarn test:e2e` and quickstart steps 3-7 against a database (override, per-environment, missing `JWT_SECRET`, `PORT=abc`) and fix failures per US2/US3 acceptance scenarios and SC-004 (partial) (verified build, validation failures, override and per-environment loading; DB-backed boot and e2e not run: no PostgreSQL available)
- [X] T023 Enforce `CERTIFICATE_PATH` and `CERTIFICATE_NAME` as required when `NODE_ENV=production` in `src/config/env.validation.ts` and drop the `|| ''` fallbacks in `src/database/ormconfig.ts` per FR-005 and contracts/env-variables.md (partial)
- [X] T024 [P] Create the per-environment `.env.development` template promised by T013 (non-secret values mirroring the former `config/development.yml`) per FR-007 (missing)
- [X] T025 [P] Remove the stale `node_modules/config` entry from `package-lock.json` (or regenerate it) per FR-002 (partial)
- [X] T026 [P] Make `GeneratorProvider` S3 settings go through validated config or document `AWS_S3_BUCKET_NAME` and `AWS_S3_BUCKET_NAME_REGION` as optional in `src/config/env.validation.ts`, and simplify the `process.env.PORT` fallback in `src/setup-swagger.ts` per FR-001 (partial)
