# Contract: Resources and Access Matrix

Every row is a resource served by the shared CRUD base ([api-conventions.md](api-conventions.md)).
The access columns **must produce the same outcome as the current RLS policies** (FR-009, SC-003).
The e2e permission-matrix suite is generated from this table.

Legend: **A** admin (`super_admin`/`managing_director`), **S** staff (any non-customer role),
**O** owner (`userId`/`createdBy` = caller), **P** portal customer limited to clients where
`portalUserId` = caller, **–** denied. `A|O` means either one.

| Resource path | Table | Module | Read | Create | Update | Delete | Archive |
|---|---|---|---|---|---|---|---|
| `clients` | clients | crm | S \| P(own client) | S | S | A | S |
| `leads` | leads | crm | S | S | S | A | S |
| `quotes` | quotes | sales | S \| P | S | S | A | S |
| `quote-items` | quote_items | sales | S | S | S | A (child) | – |
| `projects` | projects | projects | S \| P | S | S | A | S |
| `project-phases` | project_phases | projects | S | S | S | S | – |
| `project-milestones` | project_milestones | projects | S | S | S | S | – |
| `epics` | epics | projects | S | S | S | S | – |
| `sprints` | sprints | projects | S | S | S | S | – |
| `releases` | releases | projects | S | S | S | S | – |
| `tasks` | tasks | projects | S | S | S | A | S |
| `task-comments` | task_comments | projects | S | S (createdBy = me) | – | O \| A | – |
| `invoices` | invoices | finance | S \| P | S | S | A | S |
| `invoice-items` | invoice_items | finance | S | S | S | A (child) | – |
| `payments` | payments | finance | S | S | S | A | S |
| `expenses` | expenses | finance | S | S | S | A | S |
| `finance-ledger` | finance_ledger | finance | A | – (service only) | – | – | – |
| `inventory-items` | inventory_items | inventory | S | S | S | A | S |
| `stock-movements` | stock_movements | inventory | S | S | S | A | – |
| `suppliers` | suppliers | procurement | S | S | S | A | S |
| `purchase-orders` | supplier_purchase_orders | procurement | S | S | S | A | S |
| `purchase-order-items` | purchase_order_items | procurement | S | S | S | A (child) | – |
| `production-jobs` | production_jobs | production | S | S | S | A | S |
| `print-runs` | print_runs | production | S | S | S | A | S |
| `design-briefs` | design_briefs | production | S | S | S | A | S |
| `machines` | machines | production | S | S | S | A | S |
| `workstations` | workstations | production | S | S | S | A | S |
| `maintenance-schedules` | maintenance_schedules | production | S | S | S | S | S |
| `client-assets` | client_assets | assets | S | S | S | S | S |
| `support-tickets` | support_tickets | support | S \| P | S \| P (own client, createdBy = me) | S | S | S |
| `approvals` | approvals | approvals | S | S | S | A | S |
| `employees` | employees | hr | O \| A | workflow | workflow | A | – |
| `timesheets` | timesheets | hr | O \| A | workflow | workflow | workflow | – |
| `hr-weeks` | hr_weeks | hr | O \| A | workflow | workflow | – | – |
| `leave-requests` | leave_requests | hr | O \| A | workflow | workflow | – | – |
| `payroll-runs` | payroll_runs | payroll | A \| has own item | workflow | workflow | – | – |
| `payroll-items` | payroll_items | payroll | O \| A | workflow | workflow | – | – |
| `payroll-settings` | payroll_settings | payroll | A | A | A | – | – |
| `salary-bands` | salary_bands | payroll | S | A | A | A | – |
| `notifications` | notifications | notifications | O | – (service only) | O (mark read) | O | – |

"workflow" means the generic write endpoint is **disabled**. Writes go only through the
workflow endpoints in [business-rules.md](business-rules.md), as `hr_action` required.
"(child)" means a hard delete with no archive (FR-014). It stays admin-only as in the current RLS. Today a staff delete silently removes 0 rows; the api returns 403 instead.

## Includes and search (allow-lists)

| Resource | `include` | `q` searches |
|---|---|---|
| `projects`, `quotes`, `invoices`, `support-tickets`, `client-assets` | `client` | name/number/title |
| `purchase-orders` | `supplier` | `poNumber` |
| `tasks` | `project`, `assignee` | `title` |
| all others | – | the resource's label column |

These replace the only two PostgREST joins in use today: `*, clients(name)` and `*, suppliers(name)`.
