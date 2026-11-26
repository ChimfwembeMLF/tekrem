# Contract: Business Rules (triggers and RPCs moved to services)

Every database function, trigger and RPC the client relies on, mapped to the api service
method that replaces it. **The original SQL is the behavioural specification.** Each rule's
unit test is written from that SQL before the port (Constitution VI). Each row runs in a
single transaction (FR-013).

## Workflow endpoints (replace RPCs)

| Endpoint | Access | Replaces | Behaviour |
|---|---|---|---|
| POST `/hr/employees/onboard` | A | `hr_action('onboard')` | Create the employee record (and link it to a user if given) |
| PATCH `/hr/employees/:id/employment` | A | `hr_action('employment')` | Change status, title or pay fields |
| POST `/hr/employees/:id/link` | A | `hr_link_employee` | Link the employee to a user account |
| POST `/hr/timesheets` | O | `hr_action('log_time')` | Owner logs time. Rejected (409) if the week is submitted or approved, or the period is paid |
| DELETE `/hr/timesheets/:id` | O | `hr_action('remove_time')` | Same locks |
| POST `/hr/weeks/:weekStart/submit` | O | `hr_action('submit_week')` | `draft → submitted` |
| POST `/hr/weeks/:id/review` | A | `hr_action('review_week')` | `{ decision: approved\|rejected, note }`. Stamps reviewer and approves the timesheets (`trg_timesheet_approval`) |
| POST `/hr/leave-requests` | O | `hr_action('request_leave')` | Validates work days (`hr_workdays`) and the payroll lock |
| POST `/hr/leave-requests/:id/review` | A | `hr_action('review_leave')` | Row lock (`FOR UPDATE`) |
| POST `/hr/leave-requests/:id/cancel` | O | `hr_action('cancel_leave')` | |
| POST `/payroll/runs` | A | `hr_action('payroll_create')` | `{ period }`. Snapshots items using `hr_calc_payslip` and `hr_paye` |
| PATCH `/payroll/runs/:id/items/:itemId` | A | `hr_action('payroll_adjust')` | Draft runs only |
| POST `/payroll/runs/:id/approve` | A | `hr_action('payroll_approve')` | `draft → approved`. Items become immutable |
| POST `/payroll/runs/:id/pay` | A | `hr_action('payroll_pay')` + `trg_payroll_post_ledger` | `{ paymentReference }`. Posts ledger entries and locks the period |
| POST `/finance/remittances` | A | `finance_remit` | Posts statutory remittance ledger entries (`posted`/`due`) |
| GET `/hr/overview` | O \| A | `hrOptions` query bundle in `client/src/lib/hr/data.ts` | One call returning `{ me, isAdmin, employees, time, weeks, leave, runs, items, projects, tasks, profiles, roles }`, filtered by access |

## Rules applied inside resource writes (replace triggers)

| Trigger / function | When | Service method | Rule |
|---|---|---|---|
| `recalc_invoice_totals` | invoice item create/update/delete | `InvoicesService.recalculateTotals` | Subtotal, tax and total from items |
| `reconcile_invoice_payments` | payment create/update/delete | `InvoicesService.reconcilePayments` | `amountPaid`, then status `partial`/`paid` |
| `recalc_po_total` | PO item create/update/delete | `PurchaseOrdersService.recalculateTotal` | |
| `trg_po_received` | PO status → `received` | `PurchaseOrdersService.receive` | Creates `in` stock movements per item |
| `apply_stock_movement` | stock movement create/update/delete | `StockService.applyMovement` | Signed delta on `inventoryItems.quantity` |
| `trg_sprint_status` | sprint create/update | `SprintsService` | Stamps start and completion dates on status change |
| `trg_release_status` | release update | `ReleasesService` | Stamps `releasedAt` |
| `trg_milestone_done` | milestone update | `MilestonesService` | Stamps `completedAt` |
| `trg_ticket_sla` | ticket create/update | `SupportTicketsService.applySla` | `slaDueAt` from priority, `resolvedAt` on resolve |
| `hr_guard_*`, `hr_leave_payroll_lock`, `hr_validate_payroll_transition` | HR/payroll writes | enforced by the workflow services above | |
| `handle_new_user` | account activation | `AuthService.activate` | Default `fullName`, first super admin bootstrap |
| `update_updated_at_column` | any update | `@UpdateDateColumn` | |

## Notifications (replace `notify_user` / `notify_roles` triggers)

`NotificationsService.notifyUsers(userIds, payload, manager)` and `.notifyRoles(roles, payload, manager)`
are called **inside** the business transaction. Delivery to the stream happens after commit.

| Trigger | Event | Recipients |
|---|---|---|
| `trg_task_assigned` | Task assignee set or changed | the new assignee |
| `trg_notify_approval` | Approval created or status changed | requester / approver per the SQL |
| `trg_notify_invoice_status` | Invoice status changed | finance roles |
| `trg_notify_job_status` | Production job status changed | production roles |
| `trg_notify_project_status` | Project status changed | project manager / roles per the SQL |
| `trg_ticket_notify` | Ticket created or status changed | per the SQL (includes the portal customer) |

Recipient and message text must match the SQL exactly. Unit tests assert both.
