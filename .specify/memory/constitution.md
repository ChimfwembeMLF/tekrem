<!--
SYNC IMPACT REPORT
==================
Version change: (unfilled template) → 1.0.0
Bump rationale: First ratified constitution; every placeholder replaced with concrete,
enforceable principles (MAJOR initial adoption).

Modified principles (template slot → adopted title):
  - [PRINCIPLE_1_NAME] → I. Single Backend, No Backend-as-a-Service
  - [PRINCIPLE_2_NAME] → II. Modular, Feature-Oriented Architecture
  - [PRINCIPLE_3_NAME] → III. Layered Responsibilities
  - [PRINCIPLE_4_NAME] → IV. Typed Contracts at Every Boundary
  - [PRINCIPLE_5_NAME] → V. Server-Enforced Security and Business Rules
  Added beyond template: VI. Testing Discipline, VII. Clean Code Conventions

Added sections:
  - Technology Stack & Repository Structure (was [SECTION_2_NAME])
  - Development Workflow & Quality Gates (was [SECTION_3_NAME])
  - Governance (filled)

Removed sections: none

Templates and dependent files:
  ✅ .specify/templates/plan-template.md: Constitution Check gates listed concretely
  ✅ .specify/templates/tasks-template.md: tests no longer blanket-OPTIONAL (Principle VI)
  ✅ .specify/templates/spec-template.md: reviewed, no mandatory-section change needed
  ✅ .claude/skills/speckit-*/SKILL.md: reviewed, they read the constitution generically;
     no outdated references
  ⚠ client/AGENTS.md: describes Supabase DB functions (hr_action, table guards); rewrite
     once those rules move into api modules
  ⚠ client/README.md: lists Prisma and React Router; actual stack is TypeORM and
     TanStack Router. Align with the "Technology Stack" section
  ⚠ api/README.md: still the NestJS starter boilerplate above the Configuration section
  ⚠ api/specs/001-env-only-config/plan.md: its Constitution Check says "unfilled
     template". Historical; leave as-is, but new plans must use the real gates

Follow-up TODOs:
  - TODO(SUPABASE_REMOVAL): the removal itself is a feature. Run /speckit-specify for it
    (auth → api JWT, data access → api endpoints, supabase/ + drizzle/ migrations →
    TypeORM migrations in api, remove @supabase/supabase-js and @lovable.dev/cloud-auth-js).
  - TODO(API_STRICT_MODE): api/tsconfig.json has strictNullChecks=false; enable strict.
  - TODO(PACKAGE_MANAGER): client has bun.lock + package-lock.json, api has
    yarn.lock + package-lock.json; choose one manager per package and delete extra lockfiles.
-->

# Tekrem Creative ERP Constitution

## Core Principles

### I. Single Backend, No Backend-as-a-Service

- The NestJS application in `api/` is the ONLY backend. All data reads and writes,
  authentication, authorization, file storage access, background jobs, and third-party
  integrations (including AI providers) MUST go through `api/` HTTP endpoints.
- The client MUST NOT connect to a database or a backend-as-a-service directly. Supabase
  (`@supabase/supabase-js`, Supabase Auth, RLS policies, RPC/database functions, the
  `client/supabase/` folder) and Lovable Cloud auth (`@lovable.dev/cloud-auth-js`) are
  prohibited. New code MUST NOT add them; existing usages are legacy and MUST be removed.
- Business logic MUST NOT live in database functions, triggers, or row-level security
  policies. It lives in `api/` services, where it can be versioned, reviewed and tested.
- The database schema has exactly one owner: TypeORM entities and migrations in `api/`.
  The client MUST NOT hold ORM schemas or migrations (`client/drizzle/` is legacy).
- TanStack Start server functions in the client MAY exist only as thin
  rendering/proxy helpers. They MUST call `api/` and MUST NOT access the database or
  hold secrets other than the api base URL.

**Rationale**: Splitting logic between a BaaS and a custom API leaves two sources of truth
for auth and data rules. One backend gives one place to enforce, test and audit them.

### II. Modular, Feature-Oriented Architecture

- **API**: every business domain is a NestJS module in `api/src/modules/<feature>/`
  containing `<feature>.module.ts`, `<feature>.controller.ts`, `<feature>.service.ts`,
  `<feature>.entity.ts` (or `entities/`), `dtos/`, and co-located `*.spec.ts` files.
  Cross-cutting code lives in `api/src/common`, `guards`, `decorators`, `filters`,
  `interceptors`, `config`.
- **Client**: domain code is grouped by feature in `client/src/features/<feature>/` with
  `api/` (request functions), `hooks/` (React Query hooks), `components/`, `schemas/`
  (zod), `types.ts`, and an `index.ts` public surface. `client/src/routes/` files stay thin:
  they compose feature components and loaders and contain no data-access code.
  Shared primitives live in `client/src/components/ui` and `client/src/lib`.
- A module MUST only be used through its public surface: an exported NestJS provider, or
  a client feature's `index.ts`. Deep imports into another feature's internals and
  circular dependencies between modules are prohibited.
- A module MUST have one clear domain purpose. Modules that only group files without a
  domain purpose are not allowed.

**Rationale**: Feature modules keep change local, make ownership obvious, and let a domain
be understood, tested, or removed without touching unrelated code.

### III. Layered Responsibilities

- **API layers**: controllers handle HTTP only (routing, DTO validation, guards,
  serialization). Services hold business logic. Data access goes through TypeORM
  repositories injected into services. Controllers MUST NOT use repositories directly.
- **Client layers**: components render and handle user interaction. Server state is
  fetched and cached only through React Query hooks built on a single shared HTTP client
  (`client/src/lib/api-client.ts`) that attaches auth and normalizes errors. Components
  MUST NOT call `fetch` directly.
- Dependencies flow one way (controller → service → repository; route → component →
  hook → api function). Lower layers MUST NOT import higher ones.
- Use dependency injection (NestJS providers) rather than module-level singletons, so
  every dependency can be replaced in tests.

**Rationale**: Clear layers follow SOLID's single-responsibility and dependency-inversion
rules and make each layer testable in isolation.

### IV. Typed Contracts at Every Boundary

- Every API request and response body MUST be a DTO class validated with
  `class-validator`/`class-transformer` and documented with `@nestjs/swagger` decorators.
  The generated OpenAPI document (`api/swagger.json`) is the contract.
- The client MUST type every API call against that contract (generated types or zod
  schemas that mirror it) and MUST validate form input with zod before sending it.
- `any`, `as any`, and unchecked casts are prohibited at module and network boundaries.
  Use `unknown` and narrow it.
- A breaking API change (removed field, changed type or meaning) MUST update the client
  in the same change, or be introduced as a new versioned endpoint.
- Lists use the shared pagination DTOs (`PageOptionsDto`, `PageDto`/`PageMetaDto`).
  Errors use the shared exception filter's response shape.

**Rationale**: Explicit contracts let the client and api evolve separately without silent
breakage, and catch errors at compile time instead of in production.

### V. Server-Enforced Security and Business Rules

- Authentication uses the api's JWT (access + refresh) issued by `api/src/modules/auth`.
  Every endpoint is protected by `AuthGuard` and `RolesGuard` (RBAC) unless it is
  explicitly marked `@PublicRoute()`.
- Authorization and business rules (approval transitions, locked periods, immutable
  payroll snapshots, archive-instead-of-delete) MUST be enforced in api services, with
  multi-step writes inside a database transaction. Client-side checks are only for user
  experience and are never trusted.
- Secrets and configuration come only from environment variables, validated at startup
  (`api/src/config/env.validation.ts`). The client receives only public values
  (`VITE_*`, for example the api base URL). Secrets MUST NOT be committed.
- Shared records are archived (`archived_at`) instead of hard-deleted, unless the spec
  says otherwise (child line items MAY hard-delete).
- Passwords are hashed with bcrypt. Responses MUST NOT expose password hashes, tokens,
  or internal identifiers that are not needed (use serialization interceptors).

**Rationale**: An ERP holds financial and personnel data. Rules that only the client
enforces can be bypassed by anyone with a browser console.

### VI. Testing Discipline

- Every api service method that holds business logic MUST have Jest unit tests
  (`*.spec.ts` next to the file). Every new or changed endpoint MUST have an e2e test
  (`api/test/*.e2e-spec.ts`) covering success, validation failure, and authorization
  failure.
- Pure client logic (calculations, mappers, zod schemas, capacity rules) MUST have Vitest
  tests. Component tests are RECOMMENDED for complex interactive flows.
- A bug fix MUST include a test that fails before the fix.
- Tests MUST NOT depend on Supabase or any external hosted service. Use the NestJS
  testing module with mocked providers, or a disposable PostgreSQL database for e2e.

**Rationale**: Business rules moving from the database into services must be proven by
tests, or the migration loses the guarantees the database used to give.

### VII. Clean Code Conventions

- TypeScript `strict` mode in both packages. New api code MUST be correct under
  `strictNullChecks`, even before the flag is enabled.
- ESLint and Prettier MUST pass with zero errors in the touched package. Lint rules MUST
  NOT be disabled inline without a comment saying why.
- **Naming**: files and folders `kebab-case` (NestJS suffixes: `.module.ts`,
  `.controller.ts`, `.service.ts`, `.entity.ts`, `.dto.ts`, `.guard.ts`); classes, React
  components, types and interfaces `PascalCase`; variables and functions `camelCase`;
  constants and enum members `UPPER_SNAKE_CASE`; React hooks start with `use`; database
  tables and columns `snake_case` (via `SnakeNamingStrategy`).
- Follow SOLID, DRY, and YAGNI. Functions do one thing. Prefer composition to
  inheritance, except the shared `AbstractEntity`/`AbstractDto` bases.
- No dead code, commented-out code, or unused dependencies. Remove code when it is
  replaced.
- Use NestJS `Logger` in the api; `console.*` is not allowed in committed api code.
  Errors are thrown as typed `HttpException` subclasses and never swallowed silently.

**Rationale**: Consistent, well-known conventions make the codebase predictable for every
contributor, human or AI.

## Technology Stack & Repository Structure

The repository is a monorepo with two independently built packages:

| Package   | Purpose          | Stack |
|-----------|------------------|-------|
| `client/` | Web front end    | React 19, TypeScript, Vite, TanStack Start + Router, TanStack Query, Tailwind CSS 4, shadcn/ui (Radix), React Hook Form, zod, Vitest |
| `api/`    | Backend and API  | NestJS 11, TypeScript, TypeORM, PostgreSQL, Passport JWT (+ Google/Facebook OAuth), BullMQ + Redis, Swagger, Jest + Supertest |

- PostgreSQL is reached only by `api/`. Schema changes ship as TypeORM migrations.
  `synchronize: true` is prohibited outside local throwaway databases.
- Adding a new framework, ORM, state-management library, or hosted backend service
  requires a constitution amendment, or a justified entry in the plan's Complexity
  Tracking table.
- Each package keeps its own `package.json`, lint config, and test setup, and is built,
  linted, and tested independently. Each package MUST use exactly one package manager
  and commit only that manager's lockfile.
- Feature specs live in the package they mainly change (`api/specs/`, `client/specs/`).
  Cross-package features list both packages in the plan's Project Structure.

## Development Workflow & Quality Gates

- Non-trivial work follows Spec Kit: `/speckit-specify` → `/speckit-plan` →
  `/speckit-tasks` → `/speckit-implement`. The plan's Constitution Check MUST pass before
  research and again after design. Any violation is recorded in Complexity Tracking with
  a justification, or the design changes.
- A change is mergeable only when, in every touched package: typecheck passes, lint
  passes, all tests pass, and the build succeeds.
- API changes regenerate or update `api/swagger.json` and the matching client types in
  the same change.
- **Supabase migration rule**: no new code may depend on Supabase. A change that touches
  a Supabase-dependent client file SHOULD move that file's data access to `api/`
  endpoints. When the last usage is gone, the `@supabase/*` and `@lovable.dev/cloud-auth-js`
  packages, `client/src/integrations/supabase/`, `client/supabase/`, and `client/drizzle/`
  MUST be deleted.
- Commits use Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`,
  `chore:`) with an optional scope of `client` or `api`.
- Code review checks compliance with this constitution. A reviewer MUST block a change
  that violates a MUST rule unless the plan records a justified exception.

## Governance

- This constitution overrides other practices, READMEs, and agent guidance files
  (`client/AGENTS.md`, `CLAUDE.md`). When they conflict, this document wins and the
  conflicting file is updated.
- **Amendments** are made with `/speckit-constitution`, include a Sync Impact Report,
  and update the dependent templates in `.specify/templates/` in the same change.
- **Versioning** follows semantic versioning: MAJOR for removing or redefining a
  principle in a backward-incompatible way, MINOR for a new principle or section or
  materially expanded guidance, PATCH for clarifications and wording.
- **Compliance**: every plan runs the Constitution Check gate. `/speckit-analyze` treats
  constitution violations as CRITICAL. The constitution is reviewed when a major
  dependency or architectural change is planned.

**Version**: 1.0.0 | **Ratified**: 2026-11-17 | **Last Amended**: 2026-11-17
