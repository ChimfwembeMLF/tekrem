import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The 40 business tables and 21 enums, carried over exactly from the Supabase schema
 * (client/supabase/migrations + client/drizzle/migrations, research R13).
 *
 * GENERATED: the migrations were replayed into a shadow database, RLS/policies/functions/
 * triggers and the auth objects (profiles, user_roles, app_role) were removed, and the
 * remaining public schema was dumped with pg_dump. Business rules that lived in triggers
 * and functions are now api services (contracts/business-rules.md). Do not edit by hand;
 * add a new migration instead.
 */
export class BusinessSchema1763600000001 implements MigrationInterface {
  name = 'BusinessSchema1763600000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const statement of STATEMENTS) {
      await queryRunner.query(statement);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS public.approvals, public.client_assets, public.clients, public.design_briefs, public.employees, public.epics, public.expenses, public.finance_ledger, public.hr_weeks, public.inventory_items, public.invoice_items, public.invoices, public.leads, public.leave_requests, public.machines, public.maintenance_schedules, public.notifications, public.payments, public.payroll_items, public.payroll_runs, public.payroll_settings, public.print_runs, public.production_jobs, public.project_milestones, public.project_phases, public.projects, public.purchase_order_items, public.quote_items, public.quotes, public.releases, public.salary_bands, public.sprints, public.stock_movements, public.supplier_purchase_orders, public.suppliers, public.support_tickets, public.task_comments, public.tasks, public.timesheets, public.workstations CASCADE`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS public.approval_status, public.client_status, public.employment_status, public.invoice_status, public.issue_type, public.job_status, public.lead_stage, public.leave_status, public.machine_status, public.movement_type, public.payment_method, public.po_status, public.priority_level, public.project_health, public.project_status, public.project_type, public.quote_status, public.release_status, public.sprint_status, public.task_status, public.ticket_status`,
    );
  }
}

const STATEMENTS: string[] = [
  `CREATE TYPE public.approval_status AS ENUM (
    'pending',
    'approved',
    'changes_requested',
    'rejected'
)`,
  `CREATE TYPE public.client_status AS ENUM (
    'prospect',
    'active',
    'inactive',
    'archived'
)`,
  `CREATE TYPE public.employment_status AS ENUM (
    'active',
    'probation',
    'suspended',
    'terminated'
)`,
  `CREATE TYPE public.invoice_status AS ENUM (
    'draft',
    'sent',
    'partial',
    'paid',
    'overdue',
    'void'
)`,
  `CREATE TYPE public.issue_type AS ENUM (
    'story',
    'task',
    'bug',
    'spike',
    'chore'
)`,
  `CREATE TYPE public.job_status AS ENUM (
    'queued',
    'prepress',
    'printing',
    'finishing',
    'quality_check',
    'completed',
    'cancelled'
)`,
  `CREATE TYPE public.lead_stage AS ENUM (
    'new',
    'contacted',
    'qualified',
    'proposal',
    'won',
    'lost'
)`,
  `CREATE TYPE public.leave_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'cancelled'
)`,
  `CREATE TYPE public.machine_status AS ENUM (
    'idle',
    'running',
    'maintenance',
    'offline'
)`,
  `CREATE TYPE public.movement_type AS ENUM (
    'in',
    'out',
    'adjustment',
    'waste'
)`,
  `CREATE TYPE public.payment_method AS ENUM (
    'cash',
    'bank_transfer',
    'mobile_money',
    'card',
    'cheque',
    'other'
)`,
  `CREATE TYPE public.po_status AS ENUM (
    'draft',
    'sent',
    'partial',
    'received',
    'cancelled'
)`,
  `CREATE TYPE public.priority_level AS ENUM (
    'low',
    'medium',
    'high',
    'urgent'
)`,
  `CREATE TYPE public.project_health AS ENUM (
    'on_track',
    'at_risk',
    'off_track'
)`,
  `CREATE TYPE public.project_status AS ENUM (
    'planning',
    'in_progress',
    'on_hold',
    'review',
    'completed',
    'cancelled'
)`,
  `CREATE TYPE public.project_type AS ENUM (
    'software',
    'erp_implementation',
    'cloud_infrastructure',
    'cybersecurity',
    'managed_support',
    'consulting',
    'branding_creative',
    'print_production',
    'hybrid'
)`,
  `CREATE TYPE public.quote_status AS ENUM (
    'draft',
    'sent',
    'accepted',
    'rejected',
    'expired'
)`,
  `CREATE TYPE public.release_status AS ENUM (
    'planned',
    'in_progress',
    'released',
    'cancelled'
)`,
  `CREATE TYPE public.sprint_status AS ENUM (
    'planned',
    'active',
    'completed'
)`,
  `CREATE TYPE public.task_status AS ENUM (
    'backlog',
    'todo',
    'in_progress',
    'blocked',
    'review',
    'done'
)`,
  `CREATE TYPE public.ticket_status AS ENUM (
    'open',
    'triaged',
    'in_progress',
    'waiting_client',
    'resolved',
    'closed'
)`,
  `CREATE TABLE public.approvals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid,
    design_brief_id uuid,
    client_id uuid,
    title text NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    asset_url text,
    status public.approval_status DEFAULT 'pending'::public.approval_status NOT NULL,
    feedback text,
    requested_by uuid,
    decided_by uuid,
    decided_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.client_assets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid,
    name text NOT NULL,
    asset_type text,
    serial_number text,
    location text,
    purchase_date date,
    warranty_until date,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.clients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    company text,
    email text,
    phone text,
    address text,
    city text,
    country text DEFAULT 'Zambia'::text,
    industry text,
    status public.client_status DEFAULT 'prospect'::public.client_status NOT NULL,
    notes text,
    portal_user_id uuid,
    account_manager_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.design_briefs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid,
    client_id uuid,
    title text NOT NULL,
    objective text,
    deliverables text,
    brand_guidelines text,
    dimensions text,
    colour_profile text,
    due_date date,
    designer_id uuid,
    status public.task_status DEFAULT 'todo'::public.task_status NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.employees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    employee_number text NOT NULL,
    full_name text NOT NULL,
    email text,
    phone text,
    department text,
    job_title text,
    employment_status public.employment_status DEFAULT 'active'::public.employment_status NOT NULL,
    hire_date date,
    salary numeric(14,2),
    manager_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    annual_leave_days numeric DEFAULT 0 NOT NULL
)`,
  `CREATE TABLE public.epics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    color text DEFAULT '#515AA6'::text NOT NULL,
    status public.task_status DEFAULT 'todo'::public.task_status NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.expenses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category text NOT NULL,
    description text,
    amount numeric(14,2) NOT NULL,
    supplier_id uuid,
    project_id uuid,
    spent_at date DEFAULT CURRENT_DATE NOT NULL,
    receipt_url text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.finance_ledger (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    entry_date date DEFAULT CURRENT_DATE NOT NULL,
    description text NOT NULL,
    amount numeric NOT NULL,
    kind text NOT NULL,
    status text DEFAULT 'posted'::text NOT NULL,
    payroll_run_id uuid,
    employee_id uuid,
    reference text,
    created_by uuid,
    posted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT finance_ledger_kind_check CHECK ((kind = ANY (ARRAY['salary'::text, 'statutory'::text, 'manual'::text]))),
    CONSTRAINT finance_ledger_status_check CHECK ((status = ANY (ARRAY['posted'::text, 'due'::text])))
)`,
  `CREATE TABLE public.hr_weeks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    week_start date NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    note text,
    submitted_at timestamp with time zone,
    reviewed_by uuid,
    reviewed_at timestamp with time zone
)`,
  `CREATE TABLE public.inventory_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sku text NOT NULL,
    name text NOT NULL,
    category text,
    unit text DEFAULT 'pcs'::text NOT NULL,
    quantity numeric(14,2) DEFAULT 0 NOT NULL,
    reorder_level numeric(14,2) DEFAULT 0 NOT NULL,
    unit_cost numeric(14,2) DEFAULT 0 NOT NULL,
    location text,
    supplier_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.invoice_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_id uuid NOT NULL,
    description text NOT NULL,
    quantity numeric(12,2) DEFAULT 1 NOT NULL,
    unit text DEFAULT 'pcs'::text,
    unit_price numeric(14,2) DEFAULT 0 NOT NULL,
    line_total numeric(14,2) DEFAULT 0 NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.invoices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_number text NOT NULL,
    client_id uuid,
    project_id uuid,
    quote_id uuid,
    status public.invoice_status DEFAULT 'draft'::public.invoice_status NOT NULL,
    issue_date date DEFAULT CURRENT_DATE NOT NULL,
    due_date date,
    currency text DEFAULT 'ZMW'::text NOT NULL,
    subtotal numeric(14,2) DEFAULT 0 NOT NULL,
    tax_rate numeric(5,2) DEFAULT 16 NOT NULL,
    tax_amount numeric(14,2) DEFAULT 0 NOT NULL,
    discount numeric(14,2) DEFAULT 0 NOT NULL,
    total numeric(14,2) DEFAULT 0 NOT NULL,
    amount_paid numeric(14,2) DEFAULT 0 NOT NULL,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.leads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    contact_name text,
    email text,
    phone text,
    company text,
    source text,
    stage public.lead_stage DEFAULT 'new'::public.lead_stage NOT NULL,
    estimated_value numeric(14,2) DEFAULT 0,
    probability integer DEFAULT 20 NOT NULL,
    expected_close_date date,
    owner_id uuid,
    client_id uuid,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.leave_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid,
    user_id uuid,
    leave_type text DEFAULT 'annual'::text NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    days numeric(5,1) DEFAULT 1 NOT NULL,
    reason text,
    status public.leave_status DEFAULT 'pending'::public.leave_status NOT NULL,
    decided_by uuid,
    decided_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    decision_note text
)`,
  `CREATE TABLE public.machines (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    model text,
    machine_type text,
    status public.machine_status DEFAULT 'idle'::public.machine_status NOT NULL,
    location text,
    capacity_per_hour numeric(12,2),
    last_service_date date,
    next_service_date date,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.maintenance_schedules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid,
    asset_id uuid,
    title text NOT NULL,
    frequency text DEFAULT 'monthly'::text NOT NULL,
    next_due date,
    last_done date,
    assignee_id uuid,
    active boolean DEFAULT true NOT NULL,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    title text NOT NULL,
    body text,
    link text,
    category text DEFAULT 'general'::text NOT NULL,
    read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `ALTER TABLE ONLY public.notifications REPLICA IDENTITY FULL`,
  `CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_id uuid,
    client_id uuid,
    amount numeric(14,2) NOT NULL,
    method public.payment_method DEFAULT 'bank_transfer'::public.payment_method NOT NULL,
    reference text,
    paid_at timestamp with time zone DEFAULT now() NOT NULL,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.payroll_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    run_id uuid NOT NULL,
    employee_id uuid NOT NULL,
    user_id uuid,
    employee_name text NOT NULL,
    basic_pay numeric DEFAULT 0 NOT NULL,
    allowance numeric DEFAULT 0 NOT NULL,
    deductions numeric DEFAULT 0 NOT NULL,
    approved_hours numeric DEFAULT 0 NOT NULL,
    adjustment_note text,
    overtime_hours numeric DEFAULT 0 NOT NULL,
    rest_day_hours numeric DEFAULT 0 NOT NULL,
    overtime_pay numeric DEFAULT 0 NOT NULL,
    gross_pay numeric DEFAULT 0 NOT NULL,
    paye numeric DEFAULT 0 NOT NULL,
    napsa_employee numeric DEFAULT 0 NOT NULL,
    napsa_employer numeric DEFAULT 0 NOT NULL,
    nhima_employee numeric DEFAULT 0 NOT NULL,
    nhima_employer numeric DEFAULT 0 NOT NULL,
    net_pay numeric DEFAULT 0 NOT NULL
)`,
  `CREATE TABLE public.payroll_runs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    period date NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    created_by uuid,
    approved_by uuid,
    approved_at timestamp with time zone,
    paid_at timestamp with time zone,
    payment_reference text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.payroll_settings (
    id boolean DEFAULT true NOT NULL,
    overtime_after_hours numeric DEFAULT 48 NOT NULL,
    overtime_rate numeric DEFAULT 1.5 NOT NULL,
    rest_day_rate numeric DEFAULT 2 NOT NULL,
    bank_account_name text,
    opening_bank_balance numeric,
    opening_balance_date date,
    updated_by uuid,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    napsa_rate numeric DEFAULT 5 NOT NULL,
    napsa_ceiling numeric DEFAULT 28920.30 NOT NULL,
    nhima_rate numeric DEFAULT 1 NOT NULL,
    standard_week_hours numeric DEFAULT 40 NOT NULL,
    paye_bands jsonb DEFAULT '[{"rate": 0, "upto": 5100}, {"rate": 20, "upto": 7100}, {"rate": 30, "upto": 9200}, {"rate": 37, "upto": null}]'::jsonb NOT NULL,
    CONSTRAINT payroll_settings_id_check CHECK (id),
    CONSTRAINT payroll_settings_overtime_after_hours_check CHECK ((overtime_after_hours > (0)::numeric)),
    CONSTRAINT payroll_settings_overtime_rate_check CHECK ((overtime_rate >= 1.5)),
    CONSTRAINT payroll_settings_rest_day_rate_check CHECK ((rest_day_rate >= (2)::numeric))
)`,
  `CREATE TABLE public.print_runs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    production_job_id uuid NOT NULL,
    machine_id uuid,
    operator_id uuid,
    sheets_planned integer DEFAULT 0 NOT NULL,
    sheets_printed integer DEFAULT 0 NOT NULL,
    waste_sheets integer DEFAULT 0 NOT NULL,
    started_at timestamp with time zone,
    ended_at timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.production_jobs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_number text NOT NULL,
    project_id uuid,
    client_id uuid,
    title text NOT NULL,
    status public.job_status DEFAULT 'queued'::public.job_status NOT NULL,
    priority public.priority_level DEFAULT 'medium'::public.priority_level NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    substrate text,
    finishing text,
    machine_id uuid,
    workstation_id uuid,
    operator_id uuid,
    scheduled_start timestamp with time zone,
    scheduled_end timestamp with time zone,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.project_milestones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    phase_id uuid,
    title text NOT NULL,
    due_date date,
    completed boolean DEFAULT false NOT NULL,
    completed_at timestamp with time zone,
    billing_amount numeric,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.project_phases (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    name text NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    status public.task_status DEFAULT 'todo'::public.task_status NOT NULL,
    start_date date,
    end_date date,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    client_id uuid,
    quote_id uuid,
    status public.project_status DEFAULT 'planning'::public.project_status NOT NULL,
    priority public.priority_level DEFAULT 'medium'::public.priority_level NOT NULL,
    description text,
    start_date date,
    due_date date,
    budget numeric(14,2) DEFAULT 0,
    progress integer DEFAULT 0 NOT NULL,
    manager_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    project_type public.project_type DEFAULT 'software'::public.project_type NOT NULL,
    health public.project_health DEFAULT 'on_track'::public.project_health NOT NULL,
    contract_value numeric,
    planned_hours numeric,
    repo_url text,
    staging_url text,
    production_url text,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.purchase_order_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    purchase_order_id uuid NOT NULL,
    inventory_item_id uuid,
    description text NOT NULL,
    quantity numeric(12,2) DEFAULT 1 NOT NULL,
    unit_cost numeric(14,2) DEFAULT 0 NOT NULL,
    line_total numeric(14,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.quote_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quote_id uuid NOT NULL,
    description text NOT NULL,
    quantity numeric(12,2) DEFAULT 1 NOT NULL,
    unit text DEFAULT 'pcs'::text,
    unit_price numeric(14,2) DEFAULT 0 NOT NULL,
    line_total numeric(14,2) DEFAULT 0 NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.quotes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quote_number text NOT NULL,
    client_id uuid,
    lead_id uuid,
    title text NOT NULL,
    status public.quote_status DEFAULT 'draft'::public.quote_status NOT NULL,
    issue_date date DEFAULT CURRENT_DATE NOT NULL,
    valid_until date,
    currency text DEFAULT 'ZMW'::text NOT NULL,
    subtotal numeric(14,2) DEFAULT 0 NOT NULL,
    tax_rate numeric(5,2) DEFAULT 16 NOT NULL,
    tax_amount numeric(14,2) DEFAULT 0 NOT NULL,
    discount numeric(14,2) DEFAULT 0 NOT NULL,
    total numeric(14,2) DEFAULT 0 NOT NULL,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.releases (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    version text NOT NULL,
    name text,
    notes text,
    release_date date,
    status public.release_status DEFAULT 'planned'::public.release_status NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.salary_bands (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    grade text NOT NULL,
    name text NOT NULL,
    min_salary numeric NOT NULL,
    max_salary numeric NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    CONSTRAINT salary_bands_check CHECK ((max_salary >= min_salary)),
    CONSTRAINT salary_bands_min_salary_check CHECK ((min_salary >= (0)::numeric))
)`,
  `CREATE TABLE public.sprints (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    name text NOT NULL,
    goal text,
    start_date date,
    end_date date,
    status public.sprint_status DEFAULT 'planned'::public.sprint_status NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.stock_movements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    inventory_item_id uuid NOT NULL,
    movement_type public.movement_type NOT NULL,
    quantity numeric(14,2) NOT NULL,
    reference text,
    production_job_id uuid,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.supplier_purchase_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    po_number text NOT NULL,
    supplier_id uuid,
    status public.po_status DEFAULT 'draft'::public.po_status NOT NULL,
    order_date date DEFAULT CURRENT_DATE NOT NULL,
    expected_date date,
    currency text DEFAULT 'ZMW'::text NOT NULL,
    total numeric(14,2) DEFAULT 0 NOT NULL,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.suppliers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    contact_name text,
    email text,
    phone text,
    address text,
    category text,
    active boolean DEFAULT true NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.support_tickets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_number text NOT NULL,
    client_id uuid,
    project_id uuid,
    subject text NOT NULL,
    description text,
    category text,
    priority public.priority_level DEFAULT 'medium'::public.priority_level NOT NULL,
    status public.ticket_status DEFAULT 'open'::public.ticket_status NOT NULL,
    assignee_id uuid,
    sla_due_at timestamp with time zone,
    resolved_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.task_comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    body text NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
)`,
  `CREATE TABLE public.tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid,
    title text NOT NULL,
    description text,
    status public.task_status DEFAULT 'todo'::public.task_status NOT NULL,
    priority public.priority_level DEFAULT 'medium'::public.priority_level NOT NULL,
    assignee_id uuid,
    due_date date,
    estimated_hours numeric(8,2),
    logged_hours numeric(8,2) DEFAULT 0,
    "position" integer DEFAULT 0 NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    phase_id uuid,
    epic_id uuid,
    sprint_id uuid,
    release_id uuid,
    issue_type public.issue_type DEFAULT 'task'::public.issue_type NOT NULL,
    story_points integer,
    labels text[] DEFAULT '{}'::text[] NOT NULL,
    archived_at timestamp with time zone
)`,
  `CREATE TABLE public.timesheets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid,
    user_id uuid,
    work_date date DEFAULT CURRENT_DATE NOT NULL,
    hours numeric(6,2) DEFAULT 0 NOT NULL,
    project_id uuid,
    task_id uuid,
    description text,
    approved boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    billable boolean DEFAULT true NOT NULL,
    approved_by uuid,
    approved_at timestamp with time zone
)`,
  `CREATE TABLE public.workstations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    stage text DEFAULT 'prepress'::text NOT NULL,
    machine_id uuid,
    operator_id uuid,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone
)`,
  `ALTER TABLE ONLY public.approvals
    ADD CONSTRAINT approvals_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.client_assets
    ADD CONSTRAINT client_assets_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.design_briefs
    ADD CONSTRAINT design_briefs_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_employee_number_key UNIQUE (employee_number)`,
  `ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.epics
    ADD CONSTRAINT epics_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.finance_ledger
    ADD CONSTRAINT finance_ledger_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.hr_weeks
    ADD CONSTRAINT hr_weeks_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.hr_weeks
    ADD CONSTRAINT hr_weeks_user_id_week_start_key UNIQUE (user_id, week_start)`,
  `ALTER TABLE ONLY public.inventory_items
    ADD CONSTRAINT inventory_items_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.inventory_items
    ADD CONSTRAINT inventory_items_sku_key UNIQUE (sku)`,
  `ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number)`,
  `ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.machines
    ADD CONSTRAINT machines_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.maintenance_schedules
    ADD CONSTRAINT maintenance_schedules_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.payroll_items
    ADD CONSTRAINT payroll_items_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.payroll_items
    ADD CONSTRAINT payroll_items_run_id_employee_id_key UNIQUE (run_id, employee_id)`,
  `ALTER TABLE ONLY public.payroll_runs
    ADD CONSTRAINT payroll_runs_period_key UNIQUE (period)`,
  `ALTER TABLE ONLY public.payroll_runs
    ADD CONSTRAINT payroll_runs_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.payroll_settings
    ADD CONSTRAINT payroll_settings_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.print_runs
    ADD CONSTRAINT print_runs_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.production_jobs
    ADD CONSTRAINT production_jobs_job_number_key UNIQUE (job_number)`,
  `ALTER TABLE ONLY public.production_jobs
    ADD CONSTRAINT production_jobs_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.project_milestones
    ADD CONSTRAINT project_milestones_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.project_phases
    ADD CONSTRAINT project_phases_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_code_key UNIQUE (code)`,
  `ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.quote_items
    ADD CONSTRAINT quote_items_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_quote_number_key UNIQUE (quote_number)`,
  `ALTER TABLE ONLY public.releases
    ADD CONSTRAINT releases_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.salary_bands
    ADD CONSTRAINT salary_bands_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.sprints
    ADD CONSTRAINT sprints_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.supplier_purchase_orders
    ADD CONSTRAINT supplier_purchase_orders_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.supplier_purchase_orders
    ADD CONSTRAINT supplier_purchase_orders_po_number_key UNIQUE (po_number)`,
  `ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.timesheets
    ADD CONSTRAINT timesheets_pkey PRIMARY KEY (id)`,
  `ALTER TABLE ONLY public.workstations
    ADD CONSTRAINT workstations_pkey PRIMARY KEY (id)`,
  `CREATE INDEX idx_invoice_items_invoice ON public.invoice_items USING btree (invoice_id)`,
  `CREATE INDEX idx_jobs_status ON public.production_jobs USING btree (status)`,
  `CREATE INDEX idx_notifications_user ON public.notifications USING btree (user_id, read)`,
  `CREATE INDEX idx_quote_items_quote ON public.quote_items USING btree (quote_id)`,
  `CREATE INDEX idx_tasks_project ON public.tasks USING btree (project_id)`,
  `ALTER TABLE ONLY public.approvals
    ADD CONSTRAINT approvals_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.approvals
    ADD CONSTRAINT approvals_design_brief_id_fkey FOREIGN KEY (design_brief_id) REFERENCES public.design_briefs(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.approvals
    ADD CONSTRAINT approvals_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.client_assets
    ADD CONSTRAINT client_assets_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.design_briefs
    ADD CONSTRAINT design_briefs_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.design_briefs
    ADD CONSTRAINT design_briefs_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_manager_id_fkey FOREIGN KEY (manager_id) REFERENCES public.employees(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.epics
    ADD CONSTRAINT epics_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.finance_ledger
    ADD CONSTRAINT finance_ledger_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id)`,
  `ALTER TABLE ONLY public.finance_ledger
    ADD CONSTRAINT finance_ledger_payroll_run_id_fkey FOREIGN KEY (payroll_run_id) REFERENCES public.payroll_runs(id)`,
  `ALTER TABLE ONLY public.inventory_items
    ADD CONSTRAINT inventory_items_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_quote_id_fkey FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.maintenance_schedules
    ADD CONSTRAINT maintenance_schedules_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.client_assets(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.maintenance_schedules
    ADD CONSTRAINT maintenance_schedules_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.payroll_items
    ADD CONSTRAINT payroll_items_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id)`,
  `ALTER TABLE ONLY public.payroll_items
    ADD CONSTRAINT payroll_items_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.payroll_runs(id)`,
  `ALTER TABLE ONLY public.print_runs
    ADD CONSTRAINT print_runs_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES public.machines(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.print_runs
    ADD CONSTRAINT print_runs_production_job_id_fkey FOREIGN KEY (production_job_id) REFERENCES public.production_jobs(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.production_jobs
    ADD CONSTRAINT production_jobs_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.production_jobs
    ADD CONSTRAINT production_jobs_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES public.machines(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.production_jobs
    ADD CONSTRAINT production_jobs_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.production_jobs
    ADD CONSTRAINT production_jobs_workstation_id_fkey FOREIGN KEY (workstation_id) REFERENCES public.workstations(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.project_milestones
    ADD CONSTRAINT project_milestones_phase_id_fkey FOREIGN KEY (phase_id) REFERENCES public.project_phases(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.project_milestones
    ADD CONSTRAINT project_milestones_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.project_phases
    ADD CONSTRAINT project_phases_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_quote_id_fkey FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_inventory_item_id_fkey FOREIGN KEY (inventory_item_id) REFERENCES public.inventory_items(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES public.supplier_purchase_orders(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.quote_items
    ADD CONSTRAINT quote_items_quote_id_fkey FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.releases
    ADD CONSTRAINT releases_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.sprints
    ADD CONSTRAINT sprints_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_inventory_item_id_fkey FOREIGN KEY (inventory_item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_production_job_id_fkey FOREIGN KEY (production_job_id) REFERENCES public.production_jobs(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.supplier_purchase_orders
    ADD CONSTRAINT supplier_purchase_orders_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_epic_id_fkey FOREIGN KEY (epic_id) REFERENCES public.epics(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_phase_fk FOREIGN KEY (phase_id) REFERENCES public.project_phases(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_release_id_fkey FOREIGN KEY (release_id) REFERENCES public.releases(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_sprint_id_fkey FOREIGN KEY (sprint_id) REFERENCES public.sprints(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.timesheets
    ADD CONSTRAINT timesheets_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE`,
  `ALTER TABLE ONLY public.timesheets
    ADD CONSTRAINT timesheets_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.timesheets
    ADD CONSTRAINT timesheets_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE SET NULL`,
  `ALTER TABLE ONLY public.workstations
    ADD CONSTRAINT workstations_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES public.machines(id) ON DELETE SET NULL`,
];
