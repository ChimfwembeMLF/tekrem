CREATE TYPE public.project_type AS ENUM ('software','erp_implementation','cloud_infrastructure','cybersecurity','managed_support','consulting','branding_creative','print_production','hybrid');
CREATE TYPE public.project_health AS ENUM ('on_track','at_risk','off_track');
CREATE TYPE public.ticket_status AS ENUM ('open','triaged','in_progress','waiting_client','resolved','closed');

ALTER TABLE public.projects
  ADD COLUMN project_type public.project_type NOT NULL DEFAULT 'software',
  ADD COLUMN health public.project_health NOT NULL DEFAULT 'on_track',
  ADD COLUMN contract_value numeric,
  ADD COLUMN planned_hours numeric,
  ADD COLUMN repo_url text,
  ADD COLUMN staging_url text,
  ADD COLUMN production_url text;

ALTER TABLE public.timesheets ADD COLUMN billable boolean NOT NULL DEFAULT true;
ALTER TABLE public.tasks ADD COLUMN phase_id uuid;

CREATE TABLE public.project_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  status public.task_status NOT NULL DEFAULT 'todo',
  start_date date, end_date date,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  phase_id uuid REFERENCES public.project_phases(id) ON DELETE SET NULL,
  title text NOT NULL,
  due_date date,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  billing_amount numeric,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tasks ADD CONSTRAINT tasks_phase_fk FOREIGN KEY (phase_id) REFERENCES public.project_phases(id) ON DELETE SET NULL;

CREATE TABLE public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  subject text NOT NULL,
  description text,
  category text,
  priority public.priority_level NOT NULL DEFAULT 'medium',
  status public.ticket_status NOT NULL DEFAULT 'open',
  assignee_id uuid,
  sla_due_at timestamptz,
  resolved_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_phases, public.project_milestones, public.support_tickets TO authenticated;
GRANT ALL ON public.project_phases, public.project_milestones, public.support_tickets TO service_role;
ALTER TABLE public.project_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff manage phases" ON public.project_phases FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff manage milestones" ON public.project_milestones FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff manage tickets" ON public.support_tickets FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TRIGGER trg_phases_updated BEFORE UPDATE ON public.project_phases FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_milestones_updated BEFORE UPDATE ON public.project_milestones FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_tickets_updated BEFORE UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- SLA: set due time from priority; stamp resolution; notify
CREATE OR REPLACE FUNCTION public.trg_ticket_sla()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.sla_due_at IS NULL THEN
    NEW.sla_due_at := now() + CASE NEW.priority
      WHEN 'urgent' THEN interval '4 hours' WHEN 'high' THEN interval '8 hours'
      WHEN 'medium' THEN interval '24 hours' ELSE interval '72 hours' END;
  END IF;
  IF NEW.status IN ('resolved','closed') AND NEW.resolved_at IS NULL THEN NEW.resolved_at := now(); END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_tickets_sla BEFORE INSERT OR UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.trg_ticket_sla();

CREATE OR REPLACE FUNCTION public.trg_ticket_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.notify_roles(ARRAY['super_admin','managing_director']::app_role[],
      'New ticket ' || NEW.ticket_number || ' (' || NEW.priority || ')', NEW.subject, '/app/support', 'support');
    PERFORM public.notify_user(NEW.assignee_id, 'Ticket assigned: ' || NEW.ticket_number, NEW.subject, '/app/support', 'support');
  ELSIF NEW.assignee_id IS DISTINCT FROM OLD.assignee_id THEN
    PERFORM public.notify_user(NEW.assignee_id, 'Ticket assigned: ' || NEW.ticket_number, NEW.subject, '/app/support', 'support');
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_tickets_notify AFTER INSERT OR UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.trg_ticket_notify();

CREATE OR REPLACE FUNCTION public.trg_milestone_done()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.completed AND NOT COALESCE(OLD.completed,false) THEN
    NEW.completed_at := now();
    PERFORM public.notify_roles(ARRAY['super_admin','managing_director','finance_officer']::app_role[],
      'Milestone reached: ' || NEW.title, CASE WHEN NEW.billing_amount IS NOT NULL THEN 'Ready to invoice ' || NEW.billing_amount ELSE NULL END,
      '/app/projects/' || NEW.project_id, 'project');
  ELSIF NOT NEW.completed THEN NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_milestones_done BEFORE UPDATE ON public.project_milestones FOR EACH ROW EXECUTE FUNCTION public.trg_milestone_done();

REVOKE EXECUTE ON FUNCTION public.trg_ticket_sla(), public.trg_ticket_notify(), public.trg_milestone_done() FROM PUBLIC, anon, authenticated;