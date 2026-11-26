# Implementation Plan: Remove Supabase from the Client

**Branch**: `002-remove-supabase` | **Date**: 2026-11-19 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `client/specs/002-remove-supabase/spec.md`

## Summary

Move everything the web client gets from Supabase and Lovable onto the NestJS `api`, then delete
both from the client:

- **Auth**: verified email/password and Google sign-in, short JWT plus a rotating refresh cookie,
  15 roles.
- **Data**: 41 tables as per-domain modules on a shared CRUD base, with UUIDs kept.
- **Permissions**: the 128 RLS policies re-expressed as one access matrix.
- **Business rules**: 60 triggers (33 distinct rules) and 7 RPCs become transactional services.
- **Live notifications** over SSE.
- **AI drafting** moves into an `ai` api module.

The client gets one fetch-based API client, feature folders and a plain Vite config. A one-off
the api starts with an empty database: Supabase data is not migrated, and everyone registers
again.

## Technical Context

**Language/Version**: TypeScript 5.9 (api), TypeScript 5.8 (client); Node 22

**Primary Dependencies**:
- api: NestJS 11, TypeORM 0.3, Passport JWT, `@nestjs-modules/mailer`, `googleapis`
  (ID-token verification), plus new `cookie-parser`, `@anthropic-ai/sdk` and `zod`.
- client: React 19, TanStack Start/Router/Query, Tailwind 4, shadcn/ui. Removes
  `@supabase/supabase-js`, `@lovable.dev/*`, `@ai-sdk/openai`, `ai`, `drizzle-*` and `postgres`.

**Storage**: PostgreSQL 16, owned only by `api` through TypeORM migrations

**Testing**: Jest + Supertest against a disposable Postgres (api); Vitest (client)

**Target Platform**: Linux server (api), Node server via Nitro `node-server` (client SSR), modern browsers

**Project Type**: Web application. Monorepo with `client/` and `api/`

**Performance Goals**: sign-in to dashboard < 5 s (SC-005); list pages < 2 s for 5,000
records (SC-006); notifications delivered < 5 s for 95% (SC-007)

**Constraints**: zero Supabase or Lovable references in the client (SC-002); permission
results identical to the current RLS (SC-003); same-origin `/api` for cookies

**Scale/Scope**: 41 tables, about 35 routes, 30 client files using Supabase, 18 `DataPage`
screens, 15 roles, a single api instance

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Pre-research | Post-design | Evidence |
|---|---|---|---|
| **I. Single Backend** | PASS | PASS | All data, auth, realtime and AI go through `api/`. `client/supabase`, `client/drizzle` and the server function are deleted. The schema moves to TypeORM migrations (R13). No Supabase data is migrated (R12) |
| **II. Modular** | PASS | PASS | 14 api domain modules plus `common/crud`. Client `features/<domain>/` with `index.ts` surfaces. Route files keep only composition |
| **III. Layered** | PASS | PASS | controller → service → repository. Route → component → hook → `features/*/api` → `lib/api-client.ts`. `DataPage` stops calling the database directly |
| **IV. Typed Contracts** | PASS | PASS | Per-resource DTOs with Swagger. Typed client models. `const db = supabase as any` is removed. Breaking `/auth` changes ship together with the client |
| **V. Security & Rules** | PASS | PASS | Guards on every route. Access matrix = RLS ([resources.md](contracts/resources.md)). Rules in transactional services ([business-rules.md](contracts/business-rules.md)). HttpOnly refresh cookie, verified-email claim, no tokens in `localStorage` |
| **VI. Testing** | PASS | PASS | Unit test per rule, written from the SQL. Generated e2e permission matrix. Vitest for the api client and session store (R14) |
| **VII. Conventions** | PASS | PASS | camelCase JSON, kebab-case files, NestJS suffixes. New api code is strict-null-safe (R15) |
| **Tech stack: new deps** | – | JUSTIFIED | See Complexity Tracking |

## Project Structure

### Documentation (this feature)

```text
client/specs/002-remove-supabase/
├── spec.md
├── plan.md                    # this file
├── research.md                # Phase 0: R1–R15
├── data-model.md              # Phase 1
├── quickstart.md              # Phase 1: validation runbook
├── contracts/
│   ├── api-conventions.md     # base path, CRUD shape, list query, errors
│   ├── auth.md                # register/verify/login/google/refresh/logout, users, portal link
│   ├── resources.md           # 41 resources × access matrix (= RLS)
│   ├── business-rules.md      # triggers/RPCs → workflow endpoints and service methods
│   ├── notifications-stream.md
│   ├── ai-drafting.md
├── checklists/requirements.md
└── tasks.md                   # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
api/
├── src/
│   ├── main.ts                       # + global prefix /api/v1, cookie-parser, CORS allow-list
│   ├── common/
│   │   ├── abstract.entity.ts        # → uuid PK, timestamptz
│   │   ├── crud/                     # BaseCrudService, ListQueryDto, @Resource, ResourceAccessGuard
│   │   └── access/                   # AccessContext (isStaff, isAdmin, portalClientIds), scoping helpers
│   ├── database/
│   │   ├── data-source.ts            # TypeORM CLI
│   │   └── migrations/               # 0001 initial schema (41 tables, 22 enums) + auth tables
│   └── modules/
│       ├── auth/                     # sessions, email verification, Google ID token, refresh rotation
│       ├── user/                     # users, user_roles, role admin
│       ├── crm/  projects/  sales/  finance/  inventory/  procurement/
│       ├── production/  assets/  support/  approvals/  hr/  payroll/
│       ├── notifications/            # resource + SSE stream + tickets
│       └── ai/                       # story drafts
└── test/                             # e2e: auth, permission-matrix, one suite per business rule

client/
├── vite.config.ts                    # explicit plugins, /api dev proxy (no Lovable preset)
└── src/
    ├── lib/api-client.ts             # single HTTP client: bearer, refresh-once, ApiError
    ├── features/
    │   ├── auth/                     # session store, useSession, requireAuth, sign-in/up/verify, Google button
    │   ├── records/                  # typed resource registry + CRUD hooks used by DataPage
    │   ├── notifications/            # hooks incl. use-notification-stream
    │   ├── hr/  payroll/  finance/  projects/  …   # domain api + hooks + types
    │   └── ai/                       # useStoryDraft
    ├── components/erp/data-page.tsx  # resource key instead of table name
    └── routes/                       # thin: beforeLoad uses requireAuth; no data access
```

**Deleted from client**: `supabase/`, `drizzle/`, `drizzle.config.ts`, `src/integrations/`,
`src/lib/ai/`, `src/lib/lovable-error-reporting.ts`, the Supabase entries in `.env`, and the
`LOVABLE` block in `AGENTS.md`.

**Structure Decision**: an existing two-package monorepo. Feature specs live under `client/specs/`
because the client is the package being freed of Supabase. Most new code lands in `api/`.

## Delivery Order

Each step is built and tested on its own, but **production switches once, at cut-over**.
A client that is half on Supabase and half on the api cannot be released: Supabase RLS needs a
Supabase session, so once sign-in moves to the api, any screen still on Supabase stops working.
Development runs entirely against the api database. There is no data import, so screens are
tested with data created through the app or the test factories.

1. **Foundation (api)**: UUID base entity, data source and migrations, initial schema, global
   prefix, CRUD base, access context, test harness.
2. **Auth (US1, P1)**: api auth plus `features/auth` and `api-client`. The route guards switch
   to `requireAuth`, while the Supabase client is still used for data.
3. **Modules (US2, P1)**: move `DataPage` to `features/records`, then each domain in this
   order: crm → projects → sales → finance → inventory → procurement → production → assets →
   support → approvals → users/roles/settings → reports/dashboard.
4. **Rules and portal (US3/US4, P2)**: hr and payroll workflows, finance remittance, portal
   linking, notifications as a side effect of business writes.
5. **Realtime and AI (US5/US6, P3)**: SSE stream and the `ai` module.
6. **Removal**: delete Supabase and Lovable code and packages, write out the Vite config,
   update `AGENTS.md` and the README.
7. **Cut-over**: deploy api + client behind one origin → smoke test →
   switch DNS/proxy → retire the Supabase project after the 2-week window (SC-009).

## Risks

| Risk | Mitigation |
|---|---|
| Permission drift from RLS | The matrix in `resources.md` was checked against all 128 policies (child-item delete stays admin-only). A generated e2e matrix covers it |
| Rule semantics lost in translation | Unit tests are written from the original SQL before porting. The SQL files stay in git history for reference |
| camelCase rename misses a field | Typed models + `tsc --noEmit`. Each module gets a manual pass in quickstart Scenario 2 |
| Account takeover via sign-up | Accounts activate only after email verification. Login error messages don't reveal whether an account exists |
| In-process SSE does not scale out | Documented: Redis pub/sub is needed before running more than one api instance (R8) |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| New api dep `cookie-parser` | Read the HttpOnly refresh cookie (R3) | Parsing headers by hand duplicates a standard, audited middleware |
| New api dep `@anthropic-ai/sdk` | AI drafting must call a provider directly once the Lovable gateway is gone (R11, FR-018) | Raw `fetch` is ruled out by the provider's guidance and gives no typed errors |
| New api dep `zod` (AI module only) | `zodOutputFormat` gives schema-checked model output | Hand-written JSON Schema plus a separate validator duplicates the SDK helper |
| Generic CRUD base in `common/crud` | 41 resources with near-identical access rules | 41 copy-pasted controllers violate DRY; a generic `/records/:table` violates Constitution IV |
