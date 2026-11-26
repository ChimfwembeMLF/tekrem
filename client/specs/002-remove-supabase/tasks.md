---

description: "Task list for 002-remove-supabase"
---

# Tasks: Remove Supabase from the Client

**Input**: Design documents from `client/specs/002-remove-supabase/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: REQUIRED by Constitution Principle VI. That means Jest unit tests for api service
logic, Supertest e2e tests for every new endpoint, and Vitest for pure client logic. Write each
test first and confirm it fails before implementing.

**Organization**: tasks are grouped by user story (spec.md). Release is a single cut-over (see
plan.md Delivery Order). Stories are built and tested on their own, but production switches only
once Phases 9–10 are done.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US6 from spec.md
- Paths are repo-relative. `api/` = NestJS backend, `client/` = React app.

## Conventions every task follows

- Entities extend `api/src/common/abstract.entity.ts` (uuid id, `createdAt`, `updatedAt`).
  Columns are snake_case in the database and camelCase in entities and JSON (research R6).
- Each api module lives at `api/src/modules/<module>/` with `<module>.module.ts`,
  `entities/*.entity.ts`, `dtos/*.dto.ts`, `*.service.ts`, `*.controller.ts` and
  co-located `*.spec.ts` files.
- CRUD resources use `common/crud` (T016–T019) and declare access exactly as in
  [contracts/resources.md](contracts/resources.md).
- Business rules port the original SQL in `client/supabase/migrations/` and
  `client/drizzle/migrations/` (the function names are given in each task). That SQL is the
  specification.
- Client domain code lives in `client/src/features/<domain>/` using the constitution's folder
  layout (analysis C3): `api/` (request functions), `hooks/` (React Query hooks),
  `components/`, `schemas/` (zod), `types.ts`, `index.ts`. Wherever a task below says
  `api.ts` or `hooks.ts`, read it as `api/index.ts` or `hooks/index.ts` (or several files in
  that folder). Route files only compose. Components never call `fetch`.
- Every form validates its input with a zod schema before sending (Constitution IV, analysis C4).
- Every new endpoint's e2e tests cover success, **validation failure (400)** and
  authorization failure (Constitution VI, analysis C2).
- Package manager is **npm** for both packages (analysis C1): `bun` is not installed and both
  packages already have a `package-lock.json`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: dependencies, configuration and tooling

- [X] T001 Add `cookie-parser`, `@types/cookie-parser` (dev), `@nestjs/throttler` (analysis S1), `@anthropic-ai/sdk` and `zod` to `api/package.json` and install with npm. Delete `api/yarn.lock` and `client/bun.lock` so each package keeps only `package-lock.json` (analysis C1), and run `npm install` in `client/`
- [X] T002 [P] Add the new env vars to `api/src/config/env.validation.ts` and `api/src/config/env.validation.spec.ts`. Required: `CORS_ORIGINS` (comma list), `APP_URL`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`. Defaulted: `JWT_ACCESS_TTL_SECONDS=900`, `REFRESH_TTL_DAYS=30`, `AI_MODEL=claude-opus-5-5`. Optional: `ANTHROPIC_API_KEY`
- [X] T003 [P] Document all api variables, old and new, in `api/.env.example`, and add `api/.env.test` with `DB_DATABASE=tekrem_test` and `DB_SYNCHRONIZE=false`
- [X] T004 Update `api/src/main.ts`: `app.setGlobalPrefix('api/v1')`, `app.use(cookieParser())`, `app.enableCors({ origin: CORS_ORIGINS, credentials: true })`. Serve Swagger at `/api/docs` in `api/src/setup-swagger.ts`
- [X] T005 [P] Add `server.proxy: { '/api': 'http://localhost:3000' }` through the `vite` option of `defineConfig` in `client/vite.config.ts`. This is temporary until T120 rewrites the file
- [X] T006 [P] Add `"test": "vitest run"` to `client/package.json` scripts. Create `client/vitest.config.ts` (jsdom not needed, node environment, `@` alias to `src`). *Done without a separate config: Vitest already uses `vite.config.ts`, which provides the `@` alias.*
- [X] T007 [P] Create `client/.env.example` with optional `VITE_API_BASE_URL` (default `/api/v1`) and `VITE_GOOGLE_CLIENT_ID`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: schema, identity core, CRUD base, shared client HTTP layer and test harness

**⚠️ CRITICAL**: no user story work can start until this phase is complete

### Schema and identity core (api)

- [X] T008 Change `api/src/common/abstract.entity.ts` to `@PrimaryGeneratedColumn('uuid') id: string` and `timestamptz` create/update columns. Change `api/src/common/dtos/abstract.dto.ts` to `id: string`. Fix compile errors in `api/src/modules/user/**` and `api/src/common/dtos/**`
- [X] T009 Create `api/src/database/data-source.ts` (TypeORM CLI DataSource that reuses the `DB_*` env vars, `SnakeNamingStrategy`, migrations glob `src/database/migrations/*.ts`). Add `migration:generate`, `migration:run` and `migration:revert` scripts to `api/package.json`. Set `migrations` and `migrationsRun: false` in `api/src/database/ormconfig.ts`
- [X] T010 Create `api/src/database/migrations/1763600000000-IdentitySchema.ts`. It covers the `citext` extension, the `app_role` enum (15 values), `users` per data-model §1 (`status` enum `user_status`), `user_roles` (unique userId+role), `sessions` and `email_verifications`. The `down()` drops all of them
- [X] T011 Create `api/src/database/migrations/1763600000001-BusinessSchema.ts` from `client/supabase/migrations/*.sql` and `client/drizzle/migrations/*.sql`. It reproduces the 21 business enums (plus `app_role` in T010 = 22), the 40 business tables (all except `profiles`, which is merged into `users`, with FKs to `profiles`/`auth.users` re-pointed to `users(id)`), every FK, unique constraint, check constraint, default and index, and the `archived_at` columns from `drizzle/migrations/0006_archive_records.sql`. Leave out RLS, policies, grants, functions, triggers and the `supabase_realtime` publication
- [X] T012 [P] Replace `api/src/constants/role-type.ts` with `api/src/constants/app-role.ts` (`AppRole` enum with 15 values plus `ADMIN_ROLES = [SUPER_ADMIN, MANAGING_DIRECTOR]`) and update `api/src/constants/index.ts` and every importer
- [X] T013 Rewrite `api/src/modules/user/user.entity.ts` per data-model §1. Add `api/src/modules/user/entities/user-role.entity.ts` and `api/src/modules/auth/entities/session.entity.ts`. Update `api/src/modules/user/dtos/user.dto.ts` and `UserService.findOne`. Delete `api/src/entity-subscribers/` and remove `subscribers` from `ormconfig.ts`, because password hashing becomes explicit in AuthService
- [X] T014 Create `api/src/common/access/access-context.ts` (`AccessContext { userId, sessionId, roles, isStaff, isAdmin, portalClientIds }`) and `access-context.factory.ts`. It loads roles from `user_roles` and runs `SELECT id FROM clients WHERE portal_user_id = $1` through `DataSource`. `isStaff` = any role except `customer`, `isAdmin` = `super_admin` or `managing_director`. Write unit tests in `access-context.factory.spec.ts`
- [X] T015 Rewrite `api/src/modules/auth/strategies/jwt-strategy.ts`. Payload is `{ sub, sid }`. `validate` requires an `active` user and a session that is not revoked or expired, and returns an `AccessContext` as `request.user`. Register a global `APP_GUARD` that honours `@PublicRoute()` in `api/src/guards/auth.guard.ts`. Add an `@Access('staff' | 'admin')` decorator in `api/src/decorators/access.decorator.ts` and enforce it in `api/src/guards/roles.guard.ts`. Add a `@CurrentUser()` param decorator in `api/src/decorators/current-user.decorator.ts`

### CRUD base (api)

- [X] T016 [P] Create `api/src/common/crud/list-query.dto.ts` (extends `PageOptionsDto`: `q`, `sort`, `order`, `archived`, `fields`, `include`, plus open filter map, with `take` max 1000) and `api/src/common/crud/apply-list-query.ts` (applies allow-listed filters `eq`/`[in]`/`[gte]`/`[lte]`, sort, `fields` projection, `include` → `{id,name}` joins, `q` ILIKE over search columns, and archived handling to a `SelectQueryBuilder`), per [contracts/api-conventions.md](contracts/api-conventions.md)
- [X] T017 [P] Create `api/src/common/crud/resource-policy.ts`. It defines the `ResourcePolicy` type (`read`/`create`/`update`/`remove`/`archive`, each a list of `'admin'|'staff'|'owner'|'portal'|'none'|'workflow'`, plus `ownerColumn`, `portalPath`, `archivable`, `searchColumns`, `sortable`, `filterable`, `includes`). Add `scopeQuery(qb, policy, ctx)` and `assertCan(action, policy, ctx, row?)`. Missing or invisible rows give 404, and denied writes give 403
- [X] T018 Create `api/src/common/crud/base-crud.service.ts` (`BaseCrudService<E>`, which uses T016–T017). Methods: `list`, `get`, `create(dto, ctx, manager?)`, `update`, `archive`, `restore`, `remove`. Each runs in `DataSource.transaction`, and the server sets `createdBy` and `ownerColumn`. Add the hooks `beforeWrite`/`afterWrite(manager, before, after, ctx)` for business rules
- [X] T019 Create `api/src/common/crud/crud-controller.factory.ts`. `createCrudController({ path, entity, createDto, updateDto, responseDto, service })` builds the endpoints in api-conventions.md with Swagger decorators, and leaves out any endpoint whose policy is `workflow` or `none`
- [X] T020 [P] Write unit tests `api/src/common/crud/apply-list-query.spec.ts` and `api/src/common/crud/resource-policy.spec.ts`. Cover each access level, portal scoping, owner scoping, archived filtering, and rejection of filters, sorts or fields outside the allow-list

### Notifications core (used by US2, US3, US5)

- [X] T021 Create the `notifications` module with `api/src/modules/notifications/entities/notification.entity.ts` (table `notifications`) and `notifications.service.ts`. `notifyUsers(userIds, payload, manager)` and `notifyRoles(roles, payload, manager)` (resolves users through `user_roles`) insert notifications inside the caller's transaction and queue delivery on an RxJS `Subject` after commit (`manager.queryRunner` afterTransactionCommit, or return a `flush()` that the base service calls after commit). Write unit tests in `notifications.service.spec.ts` covering the payload rules of the SQL functions `notify_user` and `notify_roles`

### Test harness (api)

- [X] T022 Create `api/test/utils/test-app.ts` (boots `AppModule` with `.env.test`, runs migrations once, exports `truncateAll()`) and `api/test/utils/auth.ts` (`createUser({ email?, roles?, status? })`, `tokenFor(user)` that creates a session row and signs `{sub,sid}`, `asRole(role)` shortcut). Update `api/test/jest-e2e.json` (`maxWorkers: 1`, setup file) and fix `api/test/app.e2e-spec.ts` for the `/api/v1` prefix
- [X] T023 [P] Create `api/test/fixtures/factories.ts`, with minimal valid create payloads for every resource in [contracts/resources.md](contracts/resources.md). Each one inserts its FK parents first

*T024–T026 (one-off Supabase data import) were removed on 2026-11-20: no data is carried over (FR-017).*

### Client HTTP layer

- [X] T027 [P] Create `client/src/lib/api-types.ts` (`PageDto<T>`, `PageMeta`, `ListQuery`, `ApiErrorBody`) per api-conventions.md
- [X] T028 Create `client/src/lib/api-client.ts`. It exposes `apiClient.get/post/patch/put/delete<T>()` with base URL `import.meta.env.VITE_API_BASE_URL ?? '/api/v1'`, `credentials: 'include'`, and a bearer token from a registered `setTokenProvider()`. On a 401 it runs a single-flight `POST /auth/refresh` and replays the request once, then calls `onUnauthorized()`. It throws `ApiError { statusCode, message, details }` and serialises list queries (`status[in]=a,b`)
- [X] T029 [P] Write Vitest tests in `client/src/lib/api-client.test.ts` covering: bearer attached, concurrent 401s trigger exactly one refresh, the replay succeeds, a failed refresh calls `onUnauthorized`, query serialisation, and `ApiError` mapping

**Checkpoint**: migrations run on an empty database, `npm test` passes in both packages, and user story work can start.

---

## Phase 3: User Story 1 - Staff sign in and stay signed in (Priority: P1) 🎯 MVP

**Goal**: verified email/password and Google sign-in, sessions that survive reloads, first super
admin bootstrap, role administration, and role-based navigation, all with no Supabase auth

**Independent Test**: quickstart.md Scenario 1, with Supabase blocked in `/etc/hosts`

### Tests for User Story 1 (REQUIRED, Constitution VI) ⚠️

- [X] T030 [P] [US1] Write e2e tests in `api/test/auth.e2e-spec.ts` per [contracts/auth.md](contracts/auth.md). Cover: register gives 202, with the same response for an existing email; verify-email gives tokens and an HttpOnly `rt` cookie; an unverified account cannot log in; the login error message is identical in every case; refresh rotates the token; reusing a token revokes the session; logout; `GET /auth/me`; Google with a mocked verifier; an `unclaimed` portal invitee who registers keeps their id; the first account becomes super admin, including two registrations at once
- [X] T031 [P] [US1] Write e2e tests in `api/test/users.e2e-spec.ts`. Cover: `GET /users` for any signed-in user; `PATCH /users/me`; `PUT /users/:id/roles` is super-admin only; the last super admin cannot lose that role (409); a role change applies on the very next request with the same token; `PATCH /users/:id/status` set to disabled revokes sessions
- [X] T032 [P] [US1] Write unit tests in `api/src/modules/auth/sessions.service.spec.ts` (create, rotate, reuse detection, expiry, revokeAll) and rewrite `api/src/modules/auth/auth.service.spec.ts` (register, claim, verify, bootstrap, google, login timing-safe failure)
- [X] T033 [P] [US1] Write Vitest tests in `client/src/features/auth/session-store.test.ts` covering: bootstrap refresh on load, token provider registration, `hasRole`/`isStaff`/`isAdmin` derivation, and clearing state on sign-out

### Implementation for User Story 1: api

- [X] T034 [P] [US1] Create `api/src/modules/auth/entities/email-verification.entity.ts` per data-model §1
- [X] T035 [US1] Create `api/src/modules/auth/sessions.service.ts`: 32-byte random refresh token, SHA-256 hash stored, rotation keeps `previousTokenHash`, reuse revokes the session, 30-day expiry, `revokeAllForUser` *Shared through `api/src/modules/auth/sessions.module.ts`, so `UserModule` can revoke sessions without importing `AuthModule`. A stale-token revocation runs after the rotation transaction, so the 401 does not roll it back.*
- [X] T036 [P] [US1] Create `api/src/modules/mail/mail.module.ts` (configures `@nestjs-modules/mailer` from `MAIL_*`), `mail.service.ts` (`sendVerification(user, link)`, `sendAlreadyRegistered(user)`) and EJS templates in `api/src/modules/mail/templates/`. Links use `APP_URL/auth/verify?token=…` *Done with `nodemailer` directly (plain-text mail) instead of `@nestjs-modules/mailer`, which was removed together with `ejs`: two short emails need no template engine.*
- [X] T037 [P] [US1] Create DTOs in `api/src/modules/auth/dtos/`: `register.dto.ts` (password rules copied from `passwordSchema` in `client/src/routes/auth.tsx`), `verify-email.dto.ts`, `resend-verification.dto.ts`, `login.dto.ts` (replaces `user-login.dto.ts`), `google-login.dto.ts`, `auth-response.dto.ts` and `current-user.dto.ts`, with Swagger decorators
- [X] T038 [US1] Rewrite `api/src/modules/auth/auth.service.ts` with register, verifyEmail, resendVerification, login, loginWithGoogle, refresh, logout and me.
  - Register creates a `pending_verification` user, or moves an `unclaimed` portal invitee (T107) to `pending_verification`.
  - verifyEmail activates the account inside a transaction holding `pg_advisory_xact_lock`, and grants `super_admin` when no super admin exists (port `handle_new_user` from `client/supabase/migrations/20260719100910_*.sql`).
  - loginWithGoogle verifies the ID token with `OAuth2Client.verifyIdToken` (audience `GOOGLE_CLIENT_ID`), requires `email_verified`, then links an existing user with that email (including an `unclaimed` portal invitee) or creates one.
  - Passwords are hashed with bcrypt using `api/src/common/utils.ts`
- [X] T039 [US1] Rewrite `api/src/modules/auth/auth.controller.ts` with the endpoints in contracts/auth.md. Set and clear the cookie `rt` (`HttpOnly; Secure` outside development; `SameSite=Lax; Path=/api/v1/auth`). Mark public routes with `@PublicRoute()`. Update `auth.controller.spec.ts` and `api/src/modules/auth/auth.module.ts` (imports MailModule, Session and EmailVerification repositories)
- [X] T040 [US1] Delete the Facebook and redirect-based Google flows: `api/src/modules/auth/strategies/facebook-strategy.ts`, `google-stategy.ts`, `facebook-auth.service.ts`, `google-auth.service.ts` and `auth.type.ts` (if unused). Remove `FACEBOOK_*` and `GOOGLE_CALLBACK_URL` from `env.validation.ts` and its spec. Remove the `passport-facebook`, `passport-google-oauth20` and `express-session` dependencies and their `@types` from `api/package.json`. Then (analysis S1) register `ThrottlerModule` and apply `@Throttle` to `/auth/register`, `/auth/login`, `/auth/resend-verification` and `/auth/google` (5/min per IP + email key), with a 429 case added to `api/test/auth.e2e-spec.ts`. *Progress: the Facebook and redirect-Google files were deleted early, together with T013 (they depended on removed user columns). Still to do: env vars, packages, throttling.* *Also: Google sign-in has a separate per-IP limit of 30/min, because its body has no email to key on and offices share one IP. `GOOGLE_CLIENT_SECRET` was removed as well (ID-token verification only needs the client ID).*
- [X] T041 [P] [US1] Create user admin DTOs in `api/src/modules/user/dtos/`: `user-profile.dto.ts`, `update-me.dto.ts`, `set-roles.dto.ts` (`@IsEnum(AppRole, { each: true })`) and `set-status.dto.ts`
- [X] T042 [US1] Implement `GET /users`, `PATCH /users/me`, `GET /users/:id/roles`, `PUT /users/:id/roles` (super admin, last-super-admin guard returning 409) and `PATCH /users/:id/status` (revokes sessions) in `api/src/modules/user/user.service.ts` and `user.controller.ts`. Update `user.controller.spec.ts` and `user.service.spec.ts`

### Implementation for User Story 1: client

- [X] T043 [P] [US1] Create `client/src/features/auth/types.ts` (`CurrentUser`, `AppRole`, `AuthResponse`) and `client/src/features/auth/api.ts` (`register`, `verifyEmail`, `resendVerification`, `login`, `loginWithGoogle`, `refresh`, `logout`, `me`), all through `apiClient`
- [X] T044 [US1] Create `client/src/features/auth/session-store.ts`. It keeps the in-memory access token and `CurrentUser`, uses `useSyncExternalStore` subscriptions, has `bootstrap()` (tries `refresh` once on app load), `signIn(authResponse)` and `signOut()`, and registers `setTokenProvider` and `onUnauthorized` with `client/src/lib/api-client.ts`
- [X] T045 [US1] Create `client/src/features/auth/hooks.ts` (`useSession`, `useSignIn`, `useSignUp`, `useSignOut`, `useHasRole`), `client/src/features/auth/require-auth.ts` (`requireAuth()` for `beforeLoad`: awaits `bootstrap`, redirects to `/auth` with `redirect` search param) and `client/src/features/auth/index.ts`
- [X] T046 [P] [US1] Create `client/src/features/auth/components/google-sign-in-button.tsx`. It loads `https://accounts.google.com/gsi/client` once, renders the GIS button with `VITE_GOOGLE_CLIENT_ID`, and passes the credential to `loginWithGoogle`. Hide it when the env var is unset
- [X] T047 [US1] Rewrite `client/src/routes/auth.tsx` as sign-in and sign-up tabs using `features/auth` (keep `passwordSchema` and layout), with a "check your email" state after sign-up and "resend" support. Remove the `supabase` and `lovable` imports
- [X] T048 [P] [US1] Create `client/src/routes/auth.verify.tsx`. It reads `?token`, calls `verifyEmail`, signs in and navigates to `/app`. Errors show a resend form
- [X] T049 [US1] Update `client/src/routes/_authenticated/route.tsx` to use `requireAuth()` (replaces `supabase.auth.getUser`). Update `client/src/routes/__root.tsx` to replace the `supabase.auth.onAuthStateChange` effect with `sessionStore` subscription and to clear the query client on sign-out
- [X] T050 [P] [US1] Remove `attachSupabaseAuth` from `functionMiddleware` in `client/src/start.ts`
- [X] T051 [US1] Update `client/src/routes/_authenticated/app.tsx` header and navigation. User name, roles and sign-out come from `useSession`, and nav items are filtered by `CurrentUser.roles`, `isStaff` and `isAdmin` instead of `user_roles` queries. Leave the notification bell's realtime code for US5
- [X] T052 [P] [US1] Create `client/src/features/users/{types.ts,api.ts,hooks.ts,index.ts}` (list users, my profile, get/set roles, set status)
- [X] T053 [US1] Rewrite `client/src/routes/_authenticated/app.users.tsx` and `client/src/routes/_authenticated/app.roles.tsx` on `features/users`, with camelCase fields and role assignment that only super admins can see

**Checkpoint**: Scenario 1 passes. Pages outside auth and users may still fail on this branch
until US2 (expected, see plan.md Delivery Order).

---

## Phase 4: User Story 2 - Every ERP module works as before (Priority: P1)

**Goal**: all CRUD screens run on api resources with the same records, filters, sorting, archive
and permissions

**Independent Test**: quickstart.md Scenario 2, plus the permission-matrix e2e suite

**Depends on**: US1, for client sign-in. The api tasks only need Phase 2.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T054 [P] [US2] Create `api/test/fixtures/access-matrix.ts`, which transcribes every non-workflow row of [contracts/resources.md](contracts/resources.md) into `{ resource, read, create, update, remove, archive }`
- [X] T055 [US2] Create `api/test/permission-matrix.e2e-spec.ts`, which generates cases from T054 × role classes (admin, staff, owner, customer with no link, no role). It asserts the allowed or denied status for list, get, create, update, archive and delete (SC-003)
- [X] T056 [P] [US2] Create `api/test/resources-crud.e2e-spec.ts`, parameterised over every resource with T023 factories. It covers the create → get → list (`q`, `sort`, `fields`, `include`, equality and `[in]` filters) → update → archive (hidden from default list, shown with `archived=true`) → restore → delete round trip. Also assert that every resource rejects an invalid create payload with 400 (analysis C2)

### Implementation for User Story 2: api modules (each [P], separate directories)

- [X] T057 [P] [US2] Create the `crm` module in `api/src/modules/crm/`: entities `client.entity.ts`, `lead.entity.ts`; create and update DTOs; `clients.service.ts`, `leads.service.ts` on `BaseCrudService`; controllers through `createCrudController`. Policies come from resources.md. Clients use `portalPath: 'id'`, and the portal-link endpoints are added in US4
- [X] T058 [P] [US2] Create the `projects` module entities in `api/src/modules/projects/entities/`: `project`, `project-phase`, `project-milestone`, `epic`, `sprint`, `release`, `task` and `task-comment` `.entity.ts`, with relations (`project.client`, `task.project`, `task.assignee → User`)
- [X] T059 [US2] Create the `projects` module DTOs, services and controllers in `api/src/modules/projects/` for the 8 resources. `task-comments`: create forces `createdBy = me`, delete is `owner|admin`, there is no update. `projects` uses `portalPath: 'clientId'`
- [X] T060 [P] [US2] Create the `sales` module in `api/src/modules/sales/`: `quote.entity.ts`, `quote-item.entity.ts`, DTOs, services and controllers (`quotes` with `portalPath: 'clientId'`, `quote-items` delete admin-only)
- [X] T061 [P] [US2] Create the `finance` module in `api/src/modules/finance/`: `invoice`, `invoice-item`, `payment`, `expense` and `finance-ledger-entry` entities, DTOs (money as decimal strings, `@IsDecimal`), services and controllers. `finance-ledger` is admin read-only
- [X] T062 [P] [US2] Create the `inventory` module in `api/src/modules/inventory/`: `inventory-item`, `stock-movement` entities, DTOs, services and controllers
- [X] T063 [P] [US2] Create the `procurement` module in `api/src/modules/procurement/`: `supplier`, `supplier-purchase-order` (resource path `purchase-orders`, include `supplier`) and `purchase-order-item` entities, DTOs, services and controllers
- [X] T064 [P] [US2] Create the `production` module in `api/src/modules/production/`: `production-job`, `print-run`, `design-brief`, `machine`, `workstation` and `maintenance-schedule` entities, DTOs, services and controllers
- [X] T065 [P] [US2] Create the `assets` module in `api/src/modules/assets/`: `client-asset.entity.ts`, DTOs, service and controller (include `client`)
- [X] T066 [P] [US2] Create the `support` module in `api/src/modules/support/`: `support-ticket.entity.ts`, DTOs, service and controller (staff full access; portal read and create policy declared now, tested in US4)
- [X] T067 [P] [US2] Create the `approvals` module in `api/src/modules/approvals/`: `approval.entity.ts`, DTOs, service and controller
- [X] T068 [P] [US2] Add the notification resource endpoints in `api/src/modules/notifications/notifications.controller.ts` (owner-scoped list, `PATCH /notifications/:id` mark read, `DELETE`, `GET /notifications/unread-count`, `POST /notifications/read-all`) and their DTOs
- [X] T069 [US2] Register `CrmModule`, `ProjectsModule`, `SalesModule`, `FinanceModule`, `InventoryModule`, `ProcurementModule`, `ProductionModule`, `AssetsModule`, `SupportModule`, `ApprovalsModule` and `NotificationsModule` in `api/src/app.module.ts`, then run T055 and T056 until they pass

### Implementation for User Story 2: client

- [X] T070 [US2] Create `client/src/features/records/registry.ts`. It is a typed map from each resource key to `{ path, labelColumn, archivable }` for every resource in resources.md, plus `users` (replaces lookups of the `profiles` table). Add `client/src/features/records/types.ts` with camelCase row types per resource
- [X] T071 [US2] Create `client/src/features/records/hooks.ts` (`useResourceList(resource, query)`, `useLookup(resource, labelColumn)` using `fields=id,<label>`, `useResourceMutations(resource)` for create, update, archive, restore and delete with React Query invalidation) and `client/src/features/records/index.ts`
- [X] T072 [US2] Rewrite `client/src/components/erp/data-page.tsx` on `features/records`. The `table` prop becomes `resource: ResourceKey`. It uses server-side `q`, `sort`, `archived` and paging, and camelCase `Field.name`/`Column.key`. Remove `const db = supabase as any`, `ARCHIVABLE` (the registry provides it) and the client-side `ownerColumn` insert. Build a zod schema from the `Field` config (`client/src/features/records/schemas/field-schema.ts`) and validate before create/update (analysis C4)
- [X] T073 [US2] Rewrite `client/src/components/erp/line-items.tsx` on `features/records` (quote, invoice and PO items; delete errors show the api's 403 message)
- [X] T074 [P] [US2] Migrate `client/src/routes/_authenticated/app.clients.tsx` and `app.leads.tsx` to `resource="clients"`/`"leads"` and camelCase fields. Leave portal-link UI for US4
- [X] T075 [P] [US2] Create `client/src/features/projects/{types.ts,api.ts,hooks.ts,index.ts}` (projects, phases, milestones, epics, sprints, releases, tasks, comments)
- [X] T076 [US2] Migrate `client/src/routes/_authenticated/app.projects.index.tsx`, `app.projects.$id.tsx`, `app.tasks.tsx` and `client/src/components/erp/agile.tsx` to `features/projects` (leave the AI draft call for US6)
- [X] T077 [P] [US2] Migrate `client/src/routes/_authenticated/app.quotations.index.tsx` and `app.quotations.$id.tsx` (include `client`)
- [X] T078 [P] [US2] Create `client/src/features/finance/{types.ts,api.ts,hooks.ts,index.ts}`. Migrate `client/src/routes/_authenticated/app.finance.index.tsx`, `app.finance.invoices.$id.tsx` and the read side of `app.finance.bank.tsx` (payroll-settings bank fields and ledger). Leave remittance for US3 *Done via the generic `features/records` layer (listRecords/getRecord/createRecord) instead of a dedicated `features/finance` folder — records already covers invoices, invoice-items and payments typed access, so a separate wrapper was unnecessary. `useRemit` (US3/T105) will add `features/finance`. finance.bank reads the ledger and payroll-settings through records (payroll-settings tolerated absent until US3); remittance still uses the Supabase RPC, as specified.*
- [X] T079 [P] [US2] Migrate `client/src/routes/_authenticated/app.inventory.index.tsx` and `app.inventory.$id.tsx`
- [X] T080 [P] [US2] Migrate `client/src/routes/_authenticated/app.procurement.index.tsx`, `app.procurement.$id.tsx` and `app.suppliers.tsx` (include `supplier`)
- [X] T081 [P] [US2] Migrate `client/src/routes/_authenticated/app.production.tsx`, `app.printing.tsx`, `app.design.tsx` and `app.machines.tsx`
- [X] T082 [P] [US2] Migrate `client/src/routes/_authenticated/app.assets.tsx` and `app.support.tsx`
- [X] T083 [P] [US2] Create `client/src/features/notifications/{types.ts,api.ts,hooks.ts,index.ts}` (list, unread count, mark read, read all, delete). Migrate the list and mark-read parts of `client/src/routes/_authenticated/app.notifications.tsx` and the unread count in `app.tsx`. Leave realtime for US5
- [X] T084 [P] [US2] Migrate `client/src/routes/_authenticated/app.settings.tsx`, `app.reports.tsx`, `app.workload.tsx` and `app.index.tsx` aggregate queries to `useResourceList` with `fields` projections and filters (e.g. `fields=projectId,total,amountPaid,status`)
- [X] T085 [US2] Run `npx tsc --noEmit` and `npm run lint` in `client/`. Fix every remaining snake_case field access in the files touched by T072–T084

**Checkpoint**: Scenario 2 passes for every sidebar module, and the permission matrix and CRUD e2e suites pass.

---

## Phase 5: User Story 3 - Business rules stay enforced (Priority: P2)

**Goal**: every trigger and RPC in [contracts/business-rules.md](contracts/business-rules.md)
enforced in transactional services

**Independent Test**: quickstart.md Scenario 3 (curl against the api), plus the rule e2e suites

### Tests for User Story 3 (REQUIRED, written from the SQL before porting) ⚠️

- [ ] T086 [P] [US3] Write unit tests from `recalc_invoice_totals` and `reconcile_invoice_payments` in `api/src/modules/finance/invoices.service.spec.ts`, and from `finance_remit` in `api/src/modules/finance/remittances.service.spec.ts`
- [ ] T087 [P] [US3] Write unit tests from `recalc_po_total` and `trg_po_received` in `api/src/modules/procurement/purchase-orders.service.spec.ts`, and from `apply_stock_movement` in `api/src/modules/inventory/stock-movements.service.spec.ts`
- [ ] T088 [P] [US3] Write unit tests from `trg_sprint_status`, `trg_release_status` and `trg_milestone_done` in `api/src/modules/projects/{sprints,releases,milestones}.service.spec.ts`, and from `trg_ticket_sla` in `api/src/modules/support/support-tickets.service.spec.ts`
- [ ] T089 [P] [US3] Write unit tests from `trg_task_assigned`, `trg_notify_project_status`, `trg_notify_approval`, `trg_notify_invoice_status`, `trg_notify_job_status` and `trg_ticket_notify` in each owning service's spec. They assert recipients and message text
- [X] T090 [P] [US3] Write unit tests from `hr_workdays`, `hr_calc_payslip` and `hr_paye` (`client/drizzle/migrations/0005_*.sql`, `0008_*.sql`) in `api/src/modules/payroll/calc/*.spec.ts`
- [X] T091 [P] [US3] Write unit tests from `hr_action` (all 13 actions), `hr_link_employee`, `hr_guard_time`, `hr_guard_time_owner`, `hr_guard_payroll_time`, `hr_guard_leave`, `hr_leave_payroll_lock`, `trg_timesheet_approval` and `hr_validate_payroll_transition` in `api/src/modules/hr/*.service.spec.ts` and `api/src/modules/payroll/payroll-runs.service.spec.ts`
- [X] T092 [P] [US3] Write e2e tests in `api/test/business-rules.e2e-spec.ts` (invoice totals and status, PO receive → stock, stock deltas on create/update/delete, ticket SLA, notifications created and atomic rollback when a step fails) and `api/test/hr-payroll.e2e-spec.ts` (locked week 409, leave workflow, payroll create → adjust → approve → pay → immutable 409 → ledger entries, overview filtered by access). Include a 400 validation case for every workflow endpoint (analysis C2)

### Implementation for User Story 3: api

- [X] T093 [P] [US3] Implement `InvoicesService.recalculateTotals` and `.reconcilePayments` in `api/src/modules/finance/invoices.service.ts`. Call them from the `afterWrite` hooks of the invoice-items and payments services. Emit the invoice-status notification. Add `remittances.service.ts` and `POST /finance/remittances` (admin)
- [X] T094 [P] [US3] Implement `PurchaseOrdersService.recalculateTotal` and `.receive` (status → `received` creates `in` stock movements) in `api/src/modules/procurement/purchase-orders.service.ts`, and `applyMovement` signed deltas in `api/src/modules/inventory/stock-movements.service.ts`, all in the caller's transaction
- [X] T095 [P] [US3] Implement status-date stamping in the sprints, releases and milestones services (`api/src/modules/projects/`). Add task-assigned and project-status notifications in `tasks.service.ts` and `projects.service.ts`
- [X] T096 [P] [US3] Implement SLA and `resolvedAt` in `api/src/modules/support/support-tickets.service.ts`, the ticket notifications, the approval notifications in `api/src/modules/approvals/approvals.service.ts`, and the job-status notification in `api/src/modules/production/production-jobs.service.ts`
- [X] T097 [P] [US3] Port the pure calculators `workdays.ts`, `payslip.ts` and `paye.ts` into `api/src/modules/payroll/calc/`
- [X] T098 [US3] Create the `hr` module in `api/src/modules/hr/`: entities `employee`, `timesheet`, `hr-week` and `leave-request`. The generic writes are disabled (policy `workflow`), and reads are `owner|admin`
- [X] T099 [US3] Implement the HR workflow services and controllers in `api/src/modules/hr/`: `employees.service.ts` (onboard, employment, link), `timesheets.service.ts` (log and remove time with week, payroll and owner guards), `hr-weeks.service.ts` (submit, review → approves timesheets) and `leave-requests.service.ts` (request, review with `pessimistic_write`, cancel, payroll lock). Add `hr-overview.controller.ts` (`GET /hr/overview` per business-rules.md). Endpoints follow [contracts/business-rules.md](contracts/business-rules.md)
- [X] T100 [US3] Create the `payroll` module in `api/src/modules/payroll/`: entities `payroll-settings`, `salary-band`, `payroll-run` and `payroll-item`. CRUD resources for `payroll-settings` (admin) and `salary-bands` (staff read, admin write). `payroll-runs.service.ts` handles create (snapshot through `calc/`), adjust (draft only), approve (immutable after) and pay (`paymentReference`, posts `finance_ledger` entries, locks the period). Reads are admin, or a user with their own item. *Note: `payroll_settings` is a single-row table with a **boolean** primary key (`id = true`), not a UUID, so its entity cannot extend the UUID base classes.* Also create the singleton `payroll_settings` row (default PAYE bands, as inserted by `client/drizzle/migrations/0007_payroll_setup.sql`/`0008_*`) when it is missing: the schema migration does not include data (research R12).
- [X] T101 [US3] Register `HrModule` and `PayrollModule` in `api/src/app.module.ts`. Add the hr and payroll read rows to `api/test/fixtures/access-matrix.ts` and run T055, T091 and T092 until they pass

### Implementation for User Story 3: client

- [ ] T102 [P] [US3] Create `client/src/features/hr/{types.ts,api.ts,hooks.ts,index.ts}`. `useHrOverview()` replaces `hrOptions`, and typed workflow mutations (`logTime`, `removeTime`, `submitWeek`, `reviewWeek`, `requestLeave`, `reviewLeave`, `cancelLeave`, `onboard`, `updateEmployment`, `linkEmployee`) replace `hrAction`
- [ ] T103 [US3] Migrate `client/src/components/erp/hr-workspace.tsx`, `client/src/routes/_authenticated/app.hr.tsx` and `app.time.tsx` to `features/hr`, then delete `client/src/lib/hr/data.ts` (keep `client/src/lib/hr/rules.ts` and its test)
- [ ] T104 [P] [US3] Create `client/src/features/payroll/{types.ts,api.ts,hooks.ts,index.ts}` (settings, salary bands, runs: create, adjust, approve, pay) and migrate `client/src/routes/_authenticated/app.payroll-setup.tsx` and the payroll actions in `hr-workspace.tsx`
- [ ] T105 [US3] Replace the `finance_remit` RPC in `client/src/routes/_authenticated/app.finance.bank.tsx` with a `useRemit()` mutation in `client/src/features/finance/hooks.ts`

**Checkpoint**: Scenario 3 passes, and every rule has a passing unit test and e2e test (SC-004).

---

## Phase 6: User Story 4 - Client portal users see only their own records (Priority: P2)

**Goal**: portal customers see and reach only their linked clients' records, and staff can link
and unlink

**Independent Test**: quickstart.md Scenario 4

### Tests for User Story 4 (REQUIRED) ⚠️

- [ ] T106 [P] [US4] Write e2e tests in `api/test/portal.e2e-spec.ts` with two customers linked to clients A and B. Each sees only their own clients, quotes, projects, invoices and tickets in lists. A guessed id from the other client gives 404. A customer can create a ticket only for their own client, with `createdBy` set by the server. Unlinking applies on the next request. Link and unlink are staff only. Add the customer rows to `api/test/fixtures/access-matrix.ts`

### Implementation for User Story 4

- [ ] T107 [US4] Implement `POST /clients/:id/portal-link` (`{ email }`: find, or create an `unclaimed` user, grant `customer`, set `portalUserId`) and `DELETE /clients/:id/portal-link` in `api/src/modules/crm/clients.service.ts` and `clients.controller.ts`, with `api/src/modules/crm/dtos/portal-link.dto.ts`. Port `link_client_portal` and `unlink_client_portal` from `client/drizzle/migrations/0000_client_portal_access.sql`
- [ ] T108 [US4] Check `portalPath` scoping on `clients`, `quotes`, `projects`, `invoices` and `support-tickets`, and the ticket create rule (`createdBy = me AND clientId ∈ portalClientIds`), in `api/src/modules/support/support-tickets.service.ts`. Run T106 until it passes
- [ ] T109 [P] [US4] Add `useLinkPortal` and `useUnlinkPortal` to `client/src/features/crm/hooks.ts` (create `client/src/features/crm/{api.ts,hooks.ts,index.ts}` if T074 did not), and replace the RPC calls in `client/src/routes/_authenticated/app.clients.tsx`
- [ ] T110 [US4] Create `client/src/features/portal/{api.ts,hooks.ts,index.ts}` and rewrite `client/src/routes/_authenticated/portal.tsx` on it (camelCase fields; raise ticket)

**Checkpoint**: Scenario 4 passes, with zero cross-client leaks.

---

## Phase 7: User Story 5 - Live notifications (Priority: P3)

**Goal**: the bell and the notifications page update within 5 s without a reload, and missed
events are replayed after a reconnect

**Independent Test**: quickstart.md Scenario 5

### Tests for User Story 5 (REQUIRED) ⚠️

- [ ] T111 [P] [US5] Write e2e tests in `api/test/notifications-stream.e2e-spec.ts` per [contracts/notifications-stream.md](contracts/notifications-stream.md): a ticket works once, an expired ticket gives 401, an event arrives only after commit (none on rollback), `Last-Event-ID` replays newer events (max 100), and another user's events are never delivered. Write unit tests in `api/src/modules/notifications/stream-tickets.service.spec.ts`
- [ ] T112 [P] [US5] Write Vitest tests in `client/src/features/notifications/stream.test.ts` covering: a new ticket on every connect, query invalidation on events, and backoff from 1 s to 30 s with a mocked `EventSource`

### Implementation for User Story 5

- [ ] T113 [US5] Create `api/src/modules/notifications/stream-tickets.service.ts` (in-memory, 60 s, single use) and `notifications-stream.controller.ts` (`POST /notifications/stream-ticket`, public `@Sse('stream')` that validates the ticket, filters the T021 `Subject` by userId, replays from `Last-Event-ID`, and sends a keep-alive every 25 s). Close a user's streams when `SessionsService.revokeAllForUser` runs
- [ ] T114 [US5] Create `client/src/features/notifications/stream.ts` (connection manager) and the `useNotificationStream()` hook in `client/src/features/notifications/hooks.ts`. Mount it once in `client/src/routes/_authenticated/app.tsx`, and remove both `supabase.channel(...)` subscriptions from `app.tsx` and `client/src/routes/_authenticated/app.notifications.tsx`

**Checkpoint**: Scenario 5 passes (SC-007).

---

## Phase 8: User Story 6 - AI story drafting stays staff-only (Priority: P3)

**Goal**: story drafting through the api `ai` module, staff only, with no Lovable gateway

**Independent Test**: quickstart.md Scenario 6

### Tests for User Story 6 (REQUIRED) ⚠️

- [ ] T115 [P] [US6] Write unit tests in `api/src/modules/ai/story-drafts.service.spec.ts` with a mocked Anthropic client: parsed output is mapped, `stop_reason: 'refusal'` gives a 502, a null `parsed_output` gives a 502, an SDK `APIError` gives a 502, and a missing key gives a 503. Write e2e tests in `api/test/ai.e2e-spec.ts` (customer 403 with the exact message, validation 400, staff 200 with the provider mocked)

### Implementation for User Story 6

- [ ] T116 [P] [US6] Create `api/src/modules/ai/story-draft.schema.ts` (zod: `refinedStory`, `acceptanceCriteria` 3–7 items, `storyPoints` ∈ {1,2,3,5,8,13,21}, `rationale`, `risks` max 3) and `api/src/modules/ai/dtos/{create-story-draft.dto.ts,story-draft.dto.ts}` per [contracts/ai-drafting.md](contracts/ai-drafting.md)
- [ ] T117 [US6] Create `api/src/modules/ai/anthropic.provider.ts` (an `Anthropic` client from `ANTHROPIC_API_KEY`, or null when unset), `story-drafts.service.ts` (`client.messages.parse` with `model: AI_MODEL`, `max_tokens: 16000`, the system prompt copied from `client/src/lib/ai/story-assist.server.ts`, `output_config: { effort: 'low', format: zodOutputFormat(StoryDraftSchema) }`, and the refusal and null checks), `story-drafts.controller.ts` (`POST /ai/story-drafts`, `@Access('staff')`) and `ai.module.ts`. Register it in `api/src/app.module.ts`
- [ ] T118 [US6] Create `client/src/features/ai/{api.ts,hooks.ts,index.ts}` (`useStoryDraft`). Replace `draftStoryFn` in `client/src/components/erp/agile.tsx` and delete `client/src/lib/ai/` (`story-assist.functions.ts`, `story-assist.server.ts`, `run-id.server.ts`)

**Checkpoint**: Scenario 6 passes.

---

## Phase 9: Supabase and Lovable Removal (FR-001, FR-002, FR-003, FR-018)

**Purpose**: delete every remaining trace from the client. This runs after all stories.

- [ ] T119 Delete `client/src/integrations/` (supabase + lovable), `client/src/lib/lovable-error-reporting.ts` and its use in `client/src/routes/__root.tsx`, plus `client/supabase/`, `client/drizzle/` and `client/drizzle.config.ts`
- [ ] T120 Rewrite `client/vite.config.ts` without `@lovable.dev/vite-tanstack-config`. Use explicit plugins in this order: `tanstackStart({ server: { entry: 'server' } })`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-tsconfig-paths`, then `nitro({ preset: 'node-server' })` (build only). Set `resolve.dedupe` for react/@tanstack, the `@` alias, and the `/api` dev proxy. Keep `client/src/lib/error-capture.ts` and `error-page.ts`
- [ ] T121 Remove `@supabase/supabase-js`, `@lovable.dev/cloud-auth-js`, `@lovable.dev/vite-tanstack-config`, `@ai-sdk/openai`, `ai`, `drizzle-kit`, `drizzle-orm` and `postgres` from `client/package.json`. Reinstall and regenerate the lockfile with the package's existing manager
- [ ] T122 Remove every `SUPABASE_*` and `VITE_SUPABASE_*` line from `client/.env` (keep any other lines)
- [ ] T123 [P] Rewrite `client/AGENTS.md`: delete the `LOVABLE:BEGIN…END` block, and update the HR and payroll notes to describe the api workflow endpoints instead of `hr_action`
- [ ] T124 [P] Rewrite `client/README.md` with the actual stack (TanStack Start/Router, api backend, no Prisma), setup steps and env vars. Replace the NestJS boilerplate in `api/README.md` with project setup, migrations, the import script and test commands
- [ ] T125 Run the FR-002/SC-002 check from quickstart.md Scenario 7 (`grep -rniE "supabase|lovable"` over `client/` excluding `node_modules` and `specs`) and fix every match. Then run `npm run build` in `client/`

---

## Phase 10: Polish, Validation and Cut-over

- [ ] T126 [P] Regenerate `api/swagger.json` from the running app and commit it (Constitution IV)
- [ ] T127 [P] Check that list-filter columns have indexes (`client_id`, `project_id`, `status`, `user_id`, `archived_at`). Add `api/src/database/migrations/1763600000002-ListIndexes.ts` for any that are missing, then measure SC-005 and SC-006 with 5,000 seeded rows
- [ ] T128 Run every gate: `npm run lint && npx tsc --noEmit && npm test && npm run test:e2e` in `api/`, and `npm run lint && npx tsc --noEmit && npm test && npm run build` in `client/`
- [ ] T129 Run quickstart.md Scenarios 1–7 end to end and record the results in `client/specs/002-remove-supabase/validation.md`
- [ ] T130 Write `client/specs/002-remove-supabase/cutover.md`, the runbook for: deploy api + client behind one origin → smoke test (Scenario 1/2) → first admin registers (becomes super admin) → notify staff to register → admin assigns roles → keep the Supabase project read-only for 2 weeks (SC-009), then delete it
*T131 (delete the import script) was removed with the data import.*

---

## Dependencies and Execution Order

### Phase dependencies

- **Setup (1)** → **Foundational (2)** → user stories → **Removal (9)** → **Polish/Cut-over (10)**
- Foundational blocks everything. T011 (schema) blocks every module.

### User story dependencies

| Story | Depends on | Notes |
|---|---|---|
| US1 (P1) | Phase 2 | MVP |
| US2 (P1) | Phase 2 (api); US1 (client sign-in) | Largest phase |
| US3 (P2) | US2 modules it extends (finance, procurement, inventory, projects, support, approvals, production) | HR and payroll modules are new here |
| US4 (P2) | US2 (`crm`, `sales`, `projects`, `finance`, `support`) | |
| US5 (P3) | T021 (Phase 2), US1 (client), T083 | Independent of US3 and US4 |
| US6 (P3) | US1, plus T076 (agile.tsx migrated) | Independent of US3–US5 |

### Within each story

Tests first, and they must fail → entities → services → controllers and registration → client
feature folder → route rewrites → story checkpoint.

## Parallel Opportunities

- **Phase 1**: T002, T003, T005, T006, T007 together.
- **Phase 2**: T012 alongside T009–T011. Then T016, T017, T020, T023 and T027 together.
- **US2 api**: T057, T058, T060–T068 are separate module folders, so all can run at once, with
  T069 registering them last.
- **US2 client**: T074, T075 and T077–T084 are separate route files once T070–T073 are done.
- **US3**: the eight test tasks T086–T092, then T093–T097 in separate modules.
- **After US2**: US4, US5 and US6 can run in parallel.

### Parallel example: User Story 2 (api)

```bash
Task: "T057 crm module in api/src/modules/crm/"
Task: "T060 sales module in api/src/modules/sales/"
Task: "T061 finance module in api/src/modules/finance/"
Task: "T062 inventory module in api/src/modules/inventory/"
Task: "T063 procurement module in api/src/modules/procurement/"
Task: "T064 production module in api/src/modules/production/"
# then T069 registers all modules in app.module.ts
```

## Implementation Strategy

### MVP (US1)

Phases 1–2, then US1. Validate Scenario 1 against the empty api database. This is **not deployable to production** on its own (single cut-over, plan.md).

### Incremental build, single release

1. Foundation + US1 → sign-in works
2. US2 → all screens back on the api (a feature-complete internal demo)
3. US3 + US4 → rules and portal (release blockers: security and money)
4. US5 + US6 → realtime and AI
5. Phase 9 removal → Phase 10 validation → cut-over

## Notes

- Every [P] task touches different files from the other [P] tasks in its group.
- When a rule's SQL and this document disagree, the SQL wins. Record the difference in the PR.

---

## Phase 11: Convergence

- [X] T132 CRITICAL: run `npx eslint --fix "{src,test}/**/*.ts"` in `api/` and fix the 2 remaining `no-unused-vars` errors (`src/interceptors/serialize.interceptor.ts`, `src/snake-naming.strategy.ts`) so `npm run lint` reports zero errors per Constitution VII (contradicts)
- [X] T133 CRITICAL: delete the dead helpers `api/src/providers/generator.provider.ts` (imports the undeclared `uuid` package), `api/src/interceptors/serialize.interceptor.ts`, `api/src/decorators/serialize.decorators.ts`, `api/src/decorators/transform.decorators.ts` and `api/src/constants/token-type.ts`, and update the barrels that export them, per Constitution VII (contradicts)
- [X] T134 CRITICAL: remove the unused api dependencies `@nestjs/axios`, `axios`, `axios-retry`, `@nestjs/bullmq`, `bullmq`, `@nestjs/schedule`, `date-fns`, `ping` and `retry`, and move `@types/lodash` to `devDependencies` in `api/package.json` *(done: `lodash` and `@types/lodash` were removed entirely, because nothing imports them anymore)* (keep any with a written justification in plan.md Complexity Tracking) per Constitution VII (contradicts)
- [ ] T135 Keep unsaved form input when a session expires: `onUnauthorized` in `client/src/lib/api-client.ts` / `client/src/features/auth/session-store.ts` opens a sign-in dialog over the current page and replays the failed request after re-authentication, instead of navigating to `/auth`; add a Vitest case in `client/src/lib/api-client.test.ts` per spec edge case "session expires while filling a form" (missing)
- [ ] T136 Show a clear "service unavailable" state when the api cannot be reached: map network errors and 503 in `client/src/lib/api-client.ts` to `ApiError` with `statusCode: 0 | 503`, and render a shared `client/src/components/erp/service-unavailable.tsx` (with retry) from the React Query error boundary in `client/src/routes/__root.tsx` per spec edge case "the company backend is unreachable" (missing)
- [ ] T137 Configure production same-origin `/api`: Nitro `routeRules` proxy `/api/**` → `API_ORIGIN` in `client/vite.config.ts` (after T120), plus a documented reverse-proxy alternative in `client/README.md`, and an e2e or smoke check that the `rt` refresh cookie is sent on `/api/v1/auth/refresh`, per plan: research R4 (missing)
- [ ] T138 Make stock adjustments atomic: in `api/src/modules/inventory/stock-movements.service.ts` apply deltas with `UPDATE inventory_items SET quantity = quantity + :delta` inside the transaction (no read-modify-write), and add a concurrency case to `api/test/business-rules.e2e-spec.ts` (20 parallel movements → exact final quantity) per spec edge case "two users edit the same record at the same time" (partial)
- [ ] T139 Measure live-notification latency in `api/test/notifications-stream.e2e-spec.ts`: create 20 notifications and assert at least 95% arrive on the stream within 5 s of commit, per SC-007 (partial)
- [ ] T140 Update the spec Assumptions in `client/specs/002-remove-supabase/spec.md`: Facebook sign-in is removed from the backend (unused), not kept, matching `contracts/auth.md` and T040 (contradicts)
- [ ] T141 Remove the invented 422 example ("payment above the invoice balance") from `client/specs/002-remove-supabase/contracts/api-conventions.md`, or replace it with a rule that exists in the original SQL, per contracts/api-conventions.md § Errors (partial)
- [ ] T142 In `client/specs/002-remove-supabase/contracts/ai-drafting.md` and T117, either add the server-side refusal fallback (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`) for `claude-opus-5-5`, or record why it is omitted, per plan: research R11 (partial)
- [ ] T143 Document the public `GET /api/v1/health` endpoint (`api/src/app.controller.ts`) in `client/specs/002-remove-supabase/contracts/api-conventions.md` as the liveness check (unrequested)
- [ ] T144 Add `api/src/database/migrations/1763600000002-PayrollItemComments.ts`, restoring the two `COMMENT`s on `payroll_items` and `payroll_items.deductions` that the schema-only copy dropped, per plan: research R13 (partial)
