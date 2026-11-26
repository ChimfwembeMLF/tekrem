CREATE TYPE public.sprint_status AS ENUM ('planned','active','completed');
CREATE TYPE public.release_status AS ENUM ('planned','in_progress','released','cancelled');
CREATE TYPE public.issue_type AS ENUM ('story','task','bug','spike','chore');

CREATE TABLE public.epics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL, description text,
  color text NOT NULL DEFAULT '#515AA6',
  status public.task_status NOT NULL DEFAULT 'todo',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.sprints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL, goal text,
  start_date date, end_date date,
  status public.sprint_status NOT NULL DEFAULT 'planned',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  version text NOT NULL, name text, notes text,
  release_date date,
  status public.release_status NOT NULL DEFAULT 'planned',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.client_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  name text NOT NULL, asset_type text, serial_number text, location text,
  purchase_date date, warranty_until date, notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.maintenance_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  asset_id uuid REFERENCES public.client_assets(id) ON DELETE SET NULL,
  title text NOT NULL,
  frequency text NOT NULL DEFAULT 'monthly',
  next_due date, last_done date,
  assignee_id uuid, active boolean NOT NULL DEFAULT true, notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tasks
  ADD COLUMN epic_id uuid REFERENCES public.epics(id) ON DELETE SET NULL,
  ADD COLUMN sprint_id uuid REFERENCES public.sprints(id) ON DELETE SET NULL,
  ADD COLUMN release_id uuid REFERENCES public.releases(id) ON DELETE SET NULL,
  ADD COLUMN issue_type public.issue_type NOT NULL DEFAULT 'task',
  ADD COLUMN story_points integer,
  ADD COLUMN labels text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.timesheets ADD COLUMN approved_by uuid, ADD COLUMN approved_at timestamptz;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.epics, public.sprints, public.releases, public.task_comments, public.client_assets, public.maintenance_schedules TO authenticated;
GRANT ALL ON public.epics, public.sprints, public.releases, public.task_comments, public.client_assets, public.maintenance_schedules TO service_role;
ALTER TABLE public.epics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff manage epics" ON public.epics FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff manage sprints" ON public.sprints FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff manage releases" ON public.releases FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff read comments" ON public.task_comments FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Staff add comments" ON public.task_comments FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "Authors delete comments" ON public.task_comments FOR DELETE TO authenticated USING (created_by = auth.uid() OR public.is_admin(auth.uid()));
CREATE POLICY "Staff manage assets" ON public.client_assets FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff manage maintenance" ON public.maintenance_schedules FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- Client portal: customers see and raise tickets for their own company
CREATE POLICY "Clients read own tickets" ON public.support_tickets FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE portal_user_id = auth.uid()));
CREATE POLICY "Clients raise tickets" ON public.support_tickets FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND client_id IN (SELECT id FROM public.clients WHERE portal_user_id = auth.uid()));

CREATE TRIGGER trg_epics_updated BEFORE UPDATE ON public.epics FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_sprints_updated BEFORE UPDATE ON public.sprints FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_releases_updated BEFORE UPDATE ON public.releases FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_assets_updated BEFORE UPDATE ON public.client_assets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_maint_updated BEFORE UPDATE ON public.maintenance_schedules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Only one active sprint per project; notify on sprint start/finish and release shipped
CREATE OR REPLACE FUNCTION public.trg_sprint_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'active' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'active') THEN
    IF EXISTS (SELECT 1 FROM public.sprints WHERE project_id = NEW.project_id AND status = 'active' AND id <> NEW.id) THEN
      RAISE EXCEPTION 'Another sprint is already active on this project. Complete it first.';
    END IF;
    PERFORM public.notify_roles(ARRAY['super_admin','managing_director']::app_role[], 'Sprint started: ' || NEW.name, NEW.goal, '/app/projects/' || NEW.project_id, 'project');
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    UPDATE public.tasks SET sprint_id = NULL WHERE sprint_id = NEW.id AND status <> 'done';
    PERFORM public.notify_roles(ARRAY['super_admin','managing_director']::app_role[], 'Sprint completed: ' || NEW.name, 'Unfinished cards returned to the backlog.', '/app/projects/' || NEW.project_id, 'project');
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_sprints_status BEFORE INSERT OR UPDATE ON public.sprints FOR EACH ROW EXECUTE FUNCTION public.trg_sprint_status();

CREATE OR REPLACE FUNCTION public.trg_release_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'released' AND OLD.status IS DISTINCT FROM 'released' THEN
    IF NEW.release_date IS NULL THEN NEW.release_date := current_date; END IF;
    PERFORM public.notify_roles(ARRAY['super_admin','managing_director','sales_executive']::app_role[], 'Released ' || NEW.version, NEW.name, '/app/projects/' || NEW.project_id, 'project');
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_releases_status BEFORE UPDATE ON public.releases FOR EACH ROW EXECUTE FUNCTION public.trg_release_status();

CREATE OR REPLACE FUNCTION public.trg_task_assigned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.assignee_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id) THEN
    PERFORM public.notify_user(NEW.assignee_id, 'Card assigned to you', NEW.title, CASE WHEN NEW.project_id IS NOT NULL THEN '/app/projects/' || NEW.project_id ELSE '/app/tasks' END, 'project');
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_tasks_assigned AFTER INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.trg_task_assigned();

CREATE OR REPLACE FUNCTION public.trg_timesheet_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.approved AND NOT COALESCE(OLD.approved,false) THEN
    NEW.approved_by := auth.uid(); NEW.approved_at := now();
  ELSIF NOT NEW.approved THEN NEW.approved_by := NULL; NEW.approved_at := NULL;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_timesheets_approval BEFORE UPDATE ON public.timesheets FOR EACH ROW EXECUTE FUNCTION public.trg_timesheet_approval();

REVOKE EXECUTE ON FUNCTION public.trg_sprint_status(), public.trg_release_status(), public.trg_task_assigned(), public.trg_timesheet_approval() FROM PUBLIC, anon, authenticated;