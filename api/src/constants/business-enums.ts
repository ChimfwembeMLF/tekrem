/**
 * Business enums, carried over verbatim from the Supabase schema
 * (api/src/database/migrations/1763600000001-BusinessSchema.ts). The string values are the
 * Postgres enum labels, so DTO `@IsEnum` validation and the stored values stay identical.
 */

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  CHANGES_REQUESTED = 'changes_requested',
  REJECTED = 'rejected',
}

export enum ClientStatus {
  PROSPECT = 'prospect',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ARCHIVED = 'archived',
}

export enum EmploymentStatus {
  ACTIVE = 'active',
  PROBATION = 'probation',
  SUSPENDED = 'suspended',
  TERMINATED = 'terminated',
}

export enum InvoiceStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  PARTIAL = 'partial',
  PAID = 'paid',
  OVERDUE = 'overdue',
  VOID = 'void',
}

export enum IssueType {
  STORY = 'story',
  TASK = 'task',
  BUG = 'bug',
  SPIKE = 'spike',
  CHORE = 'chore',
}

export enum JobStatus {
  QUEUED = 'queued',
  PREPRESS = 'prepress',
  PRINTING = 'printing',
  FINISHING = 'finishing',
  QUALITY_CHECK = 'quality_check',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum LeadStage {
  NEW = 'new',
  CONTACTED = 'contacted',
  QUALIFIED = 'qualified',
  PROPOSAL = 'proposal',
  WON = 'won',
  LOST = 'lost',
}

export enum LeaveStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export enum MachineStatus {
  IDLE = 'idle',
  RUNNING = 'running',
  MAINTENANCE = 'maintenance',
  OFFLINE = 'offline',
}

export enum MovementType {
  IN = 'in',
  OUT = 'out',
  ADJUSTMENT = 'adjustment',
  WASTE = 'waste',
}

export enum PaymentMethod {
  CASH = 'cash',
  BANK_TRANSFER = 'bank_transfer',
  MOBILE_MONEY = 'mobile_money',
  CARD = 'card',
  CHEQUE = 'cheque',
  OTHER = 'other',
}

export enum PoStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  PARTIAL = 'partial',
  RECEIVED = 'received',
  CANCELLED = 'cancelled',
}

export enum PriorityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export enum ProjectHealth {
  ON_TRACK = 'on_track',
  AT_RISK = 'at_risk',
  OFF_TRACK = 'off_track',
}

export enum ProjectStatus {
  PLANNING = 'planning',
  IN_PROGRESS = 'in_progress',
  ON_HOLD = 'on_hold',
  REVIEW = 'review',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum ProjectType {
  SOFTWARE = 'software',
  ERP_IMPLEMENTATION = 'erp_implementation',
  CLOUD_INFRASTRUCTURE = 'cloud_infrastructure',
  CYBERSECURITY = 'cybersecurity',
  MANAGED_SUPPORT = 'managed_support',
  CONSULTING = 'consulting',
  BRANDING_CREATIVE = 'branding_creative',
  PRINT_PRODUCTION = 'print_production',
  HYBRID = 'hybrid',
}

export enum QuoteStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

export enum ReleaseStatus {
  PLANNED = 'planned',
  IN_PROGRESS = 'in_progress',
  RELEASED = 'released',
  CANCELLED = 'cancelled',
}

export enum SprintStatus {
  PLANNED = 'planned',
  ACTIVE = 'active',
  COMPLETED = 'completed',
}

export enum TaskStatus {
  BACKLOG = 'backlog',
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  BLOCKED = 'blocked',
  REVIEW = 'review',
  DONE = 'done',
}

export enum TicketStatus {
  OPEN = 'open',
  TRIAGED = 'triaged',
  IN_PROGRESS = 'in_progress',
  WAITING_CLIENT = 'waiting_client',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}
