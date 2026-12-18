/**
 * The typed resource registry: one entry per api resource (contracts/resources.md), plus
 * `users`. It replaces the hard-coded table names and the `ARCHIVABLE` set that `DataPage`
 * used with Supabase. `path` is the kebab-case api path, `labelColumn` is the field a lookup
 * shows, and `archivable` mirrors the resource's `archived_at` column.
 */

export interface ResourceConfig {
  /** api path segment, e.g. `purchase-orders`. */
  path: string;
  /** camelCase column shown by a lookup / used as the record's human label. */
  labelColumn: string;
  /** Whether the resource supports archive/restore (has `archivedAt`). */
  archivable: boolean;
}

export const RESOURCES = {
  clients: { path: "clients", labelColumn: "name", archivable: true },
  leads: { path: "leads", labelColumn: "title", archivable: true },
  quotes: { path: "quotes", labelColumn: "title", archivable: true },
  "quote-items": { path: "quote-items", labelColumn: "description", archivable: false },
  projects: { path: "projects", labelColumn: "name", archivable: true },
  "project-phases": { path: "project-phases", labelColumn: "name", archivable: false },
  "project-milestones": { path: "project-milestones", labelColumn: "title", archivable: false },
  epics: { path: "epics", labelColumn: "title", archivable: false },
  sprints: { path: "sprints", labelColumn: "name", archivable: false },
  releases: { path: "releases", labelColumn: "version", archivable: false },
  tasks: { path: "tasks", labelColumn: "title", archivable: true },
  "board-columns": { path: "board-columns", labelColumn: "name", archivable: false },
  "project-members": { path: "project-members", labelColumn: "role", archivable: false },
  "task-comments": { path: "task-comments", labelColumn: "body", archivable: false },
  "project-documents": { path: "project-documents", labelColumn: "title", archivable: false },
  invoices: { path: "invoices", labelColumn: "invoiceNumber", archivable: true },
  "invoice-items": { path: "invoice-items", labelColumn: "description", archivable: false },
  payments: { path: "payments", labelColumn: "reference", archivable: true },
  expenses: { path: "expenses", labelColumn: "category", archivable: true },
  "finance-ledger": { path: "finance-ledger", labelColumn: "description", archivable: false },
  "inventory-items": { path: "inventory-items", labelColumn: "name", archivable: true },
  "stock-movements": { path: "stock-movements", labelColumn: "reference", archivable: false },
  suppliers: { path: "suppliers", labelColumn: "name", archivable: true },
  "purchase-orders": { path: "purchase-orders", labelColumn: "poNumber", archivable: true },
  "purchase-order-items": {
    path: "purchase-order-items",
    labelColumn: "description",
    archivable: false,
  },
  "production-jobs": { path: "production-jobs", labelColumn: "title", archivable: true },
  "print-runs": { path: "print-runs", labelColumn: "notes", archivable: true },
  "design-briefs": { path: "design-briefs", labelColumn: "title", archivable: true },
  machines: { path: "machines", labelColumn: "name", archivable: true },
  workstations: { path: "workstations", labelColumn: "name", archivable: true },
  "maintenance-schedules": {
    path: "maintenance-schedules",
    labelColumn: "title",
    archivable: true,
  },
  "client-assets": { path: "client-assets", labelColumn: "name", archivable: true },
  "support-tickets": { path: "support-tickets", labelColumn: "subject", archivable: true },
  approvals: { path: "approvals", labelColumn: "title", archivable: true },
  notifications: { path: "notifications", labelColumn: "title", archivable: false },
  // HR / payroll (US3): paths exist once those modules land; config is harmless beforehand.
  employees: { path: "employees", labelColumn: "fullName", archivable: false },
  timesheets: { path: "timesheets", labelColumn: "description", archivable: false },
  "hr-weeks": { path: "hr-weeks", labelColumn: "status", archivable: false },
  "leave-requests": { path: "leave-requests", labelColumn: "leaveType", archivable: false },
  "payroll-runs": { path: "payroll-runs", labelColumn: "period", archivable: false },
  "payroll-items": { path: "payroll-items", labelColumn: "employeeName", archivable: false },
  "payroll-settings": {
    path: "payroll-settings",
    labelColumn: "bankAccountName",
    archivable: false,
  },
  "salary-bands": { path: "salary-bands", labelColumn: "grade", archivable: true },
  // Identity: used only as a lookup target (e.g. task assignee), replaces `profiles` reads.
  users: { path: "users", labelColumn: "fullName", archivable: false },
} as const;

export type ResourceKey = keyof typeof RESOURCES;

export function resourceConfig(resource: ResourceKey): ResourceConfig {
  return RESOURCES[resource];
}

export function isArchivable(resource: ResourceKey): boolean {
  return RESOURCES[resource].archivable;
}
