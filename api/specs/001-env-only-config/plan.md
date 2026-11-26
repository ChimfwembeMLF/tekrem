# Implementation Plan: Environment-Only Configuration

**Branch**: `001-env-only-config` | **Date**: 2026-10-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-env-only-config/spec.md`

## Summary

Remove the `config` (node-config) package and the `config/*.yml` files. All settings are read through the already-installed `@nestjs/config` `ConfigModule`, with a class-validator based `validate` function that fails startup naming any missing or invalid variable. `main.ts` stops importing `config` and reads port and environment from `ConfigService`. `.env.example` becomes the full catalogue of variables, and the README documents the YAML-to-env mapping.

## Technical Context

**Language/Version**: TypeScript 5.9, Node.js (NestJS 11)

**Primary Dependencies**: `@nestjs/config` ^4 (already present), `class-validator` (already present), `class-transformer` (confirm installed during implementation); `config` to be removed

**Storage**: PostgreSQL via TypeORM (settings only; no schema change)

**Testing**: Jest unit tests plus e2e (`test/jest-e2e.json`)

**Target Platform**: Linux server

**Project Type**: web-service (single NestJS project)

**Performance Goals**: N/A (startup-time only)

**Constraints**: Startup must fail fast on invalid config; process env must override `.env` files; behavior unchanged for equivalent values

**Scale/Scope**: About 12 source files read config; 3 YAML files removed

## Constitution Check

The constitution at `.specify/memory/constitution.md` is still the unfilled template, so it defines no enforceable gates. Result: PASS (no violations). Post-design re-check: PASS; the design adds no new project, dependency, or abstraction beyond one validation file.

## Project Structure

### Documentation (this feature)

```text
specs/001-env-only-config/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── env-variables.md
├── checklists/requirements.md
└── tasks.md             # Created by /speckit.tasks
```

### Source Code (repository root)

```text
src/
├── main.ts                          # drop `config` import; use ConfigService
├── app.module.ts                    # ConfigModule.forRoot with validate + env file list
├── setup-swagger.ts                 # verify keys (APP_VERSION, PORT)
├── config/
│   └── env.validation.ts            # new: env schema + validate()
├── database/ormconfig.ts            # align DB_NAME / DB_DATABASE naming
└── providers/generator.provider.ts  # optional: read via ConfigService
config/                              # deleted (default/development/production.yml)
.env.example                         # complete variable catalogue
README.md                            # configuration section + YAML mapping
package.json                         # remove `config` dependency
```

**Structure Decision**: Keep the single NestJS project; add one `src/config/env.validation.ts` file and delete the root `config/` directory.

## Complexity Tracking

No constitution violations to justify.
