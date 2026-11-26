# Data Model: Remove Supabase from the Client

**Feature**: 002-remove-supabase | **Date**: 2026-11-19 | **Research**: [research.md](research.md)

The business schema is **carried over as-is**: same tables, same columns, same enums.
No data is migrated (FR-017). This document lists what **changes** and how each record type maps to an api module.
For the exact column list of an unchanged table, see its `CREATE TABLE` in
`client/supabase/migrations/` or `client/drizzle/migrations/`. The first TypeORM migration
(R13) reproduces those statements.

Conventions for every entity:

- `id uuid` primary key (shared `AbstractEntity`, R1).
- `createdAt` / `updatedAt` are `timestamptz`, maintained by TypeORM (replaces the
  `update_updated_at_column` triggers).
- Database columns are snake_case (`SnakeNamingStrategy`); entity properties and JSON are
  camelCase (R6).
- Archivable entities have `archivedAt timestamptz null` (FR-014).

## 1. New and changed entities (identity and access)

### User (`users`), replaces Supabase `auth.users` + `profiles`

| Field | Type | Rules |
|---|---|---|
| id | uuid | |
| email | citext, unique | Required; stored lower-case |
| fullName | text | Required. Default for new accounts: the part of the email before `@` (same as `handle_new_user`) |
| avatarUrl | text null | |
| jobTitle, phone | text null | Carried from `profiles` |
| passwordHash | text null | bcrypt; null for `unclaimed` (portal invitees) and Google-only accounts |
| googleSub | text null, unique | Google subject ID |
| status | enum `unclaimed \| pending_verification \| active \| disabled` | Only `active` users can sign in |
| emailVerifiedAt | timestamptz null | |
| lastSignInAt | timestamptz null | |

The old `firstName`, `lastName`, `role`, `isRegisteredWithGoogle` and
`isRegisteredWithFacebook` columns are removed. The api has no production data (R1).

**State transitions**

```text
(new email) ──register──► pending_verification ──verify──► active
(portal invite, T107) ──► unclaimed ──register / Google sign-in with that email──► active
(none) ──Google sign-in (email_verified)──► active
active ◄──► disabled   (super admin only)
```

### UserRole (`user_roles`)

| Field | Type | Rules |
|---|---|---|
| userId | uuid → users | |
| role | enum `AppRole` (15 values) | `super_admin, managing_director, creative_director, production_manager, graphic_designer, brand_specialist, sales_executive, marketing_officer, receptionist, finance_officer, inventory_officer, machine_operator, print_operator, driver, customer` |

Unique on (userId, role).

Derived access levels, computed once per request and attached to `request.user`:

- **admin**: holds `super_admin` or `managing_director`
- **staff**: holds any role other than `customer`
- **customer**: holds only `customer`, or no role at all (sees the portal only)

### Session (`sessions`), new

| Field | Type | Rules |
|---|---|---|
| id | uuid | Becomes the `sid` claim in the JWT |
| userId | uuid → users | |
| refreshTokenHash | char(64) | SHA-256 of the current refresh token |
| previousTokenHash | char(64) null | Presenting this again counts as reuse and revokes the session |
| expiresAt | timestamptz | 30 days after the last rotation |
| revokedAt | timestamptz null | |
| userAgent, ip | text null | Audit only |

### EmailVerification (`email_verifications`), new

| Field | Type | Rules |
|---|---|---|
| id | uuid | |
| userId | uuid → users | |
| tokenHash | char(64) | Single use |
| pendingPasswordHash | text | Becomes the user's password when the email is verified |
| expiresAt | timestamptz | 24 hours |
| usedAt | timestamptz null | |

### StreamTicket (in memory, not persisted)

`{ ticket, userId, expiresAt }`, valid for 60 seconds and usable once. It authenticates the
notifications SSE connection (R8).

## 2. Business entities by api module

Access levels: **S** = staff, **A** = admin, **O** = owner (`userId`/`createdBy` = me), **P** =
portal customer limited to their client's records, **–** = nobody. The full matrix, which must
match the current RLS, is in [contracts/resources.md](contracts/resources.md).

| Module (`api/src/modules/…`) | Entities (table) | Archivable | Notes |
|---|---|---|---|
| `crm` | Client (`clients`), Lead (`leads`) | ✓ ✓ | `clients.portalUserId → users` |
| `projects` | Project, ProjectPhase, ProjectMilestone, Epic, Sprint, Release, Task, TaskComment | Project ✓, Task ✓ | |
| `sales` | Quote, QuoteItem | Quote ✓ | QuoteItem hard-deletes (child line item) |
| `finance` | Invoice, InvoiceItem, Payment, Expense, FinanceLedgerEntry (`finance_ledger`) | Invoice ✓, Payment ✓, Expense ✓ | Ledger is append-only, readable by admins |
| `inventory` | InventoryItem, StockMovement | InventoryItem ✓ | |
| `procurement` | Supplier, SupplierPurchaseOrder, PurchaseOrderItem | ✓ ✓ – | |
| `production` | ProductionJob, PrintRun, DesignBrief, Machine, Workstation, MaintenanceSchedule | all ✓ | |
| `assets` | ClientAsset (`client_assets`) | ✓ | |
| `support` | SupportTicket | ✓ | Portal customers can read and create their own client's tickets |
| `approvals` | Approval | ✓ | |
| `hr` | Employee, Timesheet, HrWeek, LeaveRequest | – | Writes only through workflow endpoints (R7) |
| `payroll` | PayrollSettings, SalaryBand, PayrollRun, PayrollItem | – | Approved snapshots cannot be changed |
| `notifications` | Notification | – | Owner only |
| `user` | User, UserRole | – | Profiles readable by any signed-in user; roles managed by super admin |

## 3. State machines that services enforce

Each one was enforced by a trigger or by `hr_action`. Each transition table needs unit tests
(Constitution VI).

**Timesheet week (`hr_weeks.status`)**: `draft → submitted → approved | rejected`,
`rejected → draft`.
Timesheets in a `submitted` or `approved` week, or in a period with a paid payroll run, cannot be
inserted, updated or deleted (`hr_guard_time`, `hr_guard_payroll_time`). Only the owner writes
their own time (`hr_guard_time_owner`).

**Leave (`leave_status`)**: `pending → approved | rejected` (admin), `pending | approved →
cancelled` (owner, before the start date). Direct writes are refused unless they come through
the leave workflow (`hr_guard_leave`). Leave cannot cover a period with a paid payroll run
(`hr_leave_payroll_lock`).

**Payroll run (`payroll_runs.status`)**: `draft → approved → paid` (`hr_validate_payroll_transition`).

- `payroll_create` snapshots each employee's basic pay, allowance and approved hours into
  `payroll_items`.
- `payroll_adjust` is only allowed in `draft`.
- `payroll_approve` stamps `approvedBy` and `approvedAt`. After that the items are immutable.
- `payroll_pay` requires `approved` and a `paymentReference`, then posts ledger entries
  (`trg_payroll_post_ledger`) and locks the period.

**Invoice (`invoice_status`)**: `subtotal`, `tax` and `total` are recalculated from items
(`recalc_invoice_totals`). `amountPaid` and the status (`partial`/`paid`) come from payments
(`reconcile_invoice_payments`). `void` is terminal.

**Purchase order (`po_status`)**: the total is recalculated from items (`recalc_po_total`). The
transition to `received` creates `in` stock movements for each item (`trg_po_received`).

**Stock movement (`movement_type`)**: inserting, updating or deleting a movement adjusts
`inventory_items.quantity` by the signed delta (`apply_stock_movement`).

**Sprint / Release / Milestone**: status changes stamp dates (`trg_sprint_status`,
`trg_release_status`, `trg_milestone_done`).

**Support ticket (`ticket_status`)**: `slaDueAt` is set from priority when the ticket is created
or its priority changes, and `resolvedAt` is stamped on `resolved` (`trg_ticket_sla`).

## 4. Validation rules (DTO level)

- Every enum field is validated against the enum values listed in the SQL (`IsEnum`).
- Money fields are `numeric` in the database, sent as strings in JSON (no float loss), and must
  be ≥ 0 unless the field is an adjustment.
- Foreign keys are `IsUUID`, and the service checks that the referenced record exists and is
  visible to the caller.
- The server always sets `createdBy`, `userId` (for owner-scoped records) and `portalUserId`.
  If a client sends them, they are ignored (whitelist).
- The password rules match the current client `passwordSchema` in `client/src/routes/auth.tsx`.
