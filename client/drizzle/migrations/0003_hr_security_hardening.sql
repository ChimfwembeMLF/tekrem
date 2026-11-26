CREATE OR REPLACE FUNCTION public.hr_guard_payroll_time() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid; d date; BEGIN
u:=CASE WHEN TG_OP='DELETE' THEN OLD.user_id ELSE NEW.user_id END; d:=CASE WHEN TG_OP='DELETE' THEN OLD.work_date ELSE NEW.work_date END;
IF EXISTS(SELECT 1 FROM public.payroll_items i JOIN public.payroll_runs r ON r.id=i.run_id WHERE i.user_id=u AND r.status IN ('approved','paid') AND d>=r.period AND d<r.period+interval '1 month') THEN RAISE EXCEPTION 'Time included in approved payroll cannot be changed'; END IF;
IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
CREATE TRIGGER hr_payroll_time_lock BEFORE INSERT OR UPDATE OR DELETE ON public.timesheets FOR EACH ROW EXECUTE FUNCTION public.hr_guard_payroll_time();
CREATE OR REPLACE FUNCTION public.hr_guard_time_owner() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_OP='UPDATE' AND (NEW.employee_id IS DISTINCT FROM OLD.employee_id OR NEW.user_id IS DISTINCT FROM OLD.user_id) THEN RAISE EXCEPTION 'Employee ownership cannot be changed'; END IF;
IF TG_OP='INSERT' AND NOT EXISTS(SELECT 1 FROM public.employees WHERE id=NEW.employee_id AND user_id=NEW.user_id AND employment_status IN ('active','probation')) THEN RAISE EXCEPTION 'Use a linked active employee account'; END IF; RETURN NEW; END $$;
CREATE TRIGGER hr_time_owner BEFORE INSERT OR UPDATE ON public.timesheets FOR EACH ROW EXECUTE FUNCTION public.hr_guard_time_owner();
CREATE OR REPLACE FUNCTION public.hr_link_employee(employee uuid,account uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'HR administrator access required'; END IF;
PERFORM 1 FROM public.employees WHERE id=employee FOR UPDATE;
IF NOT public.is_staff(account) OR EXISTS(SELECT 1 FROM public.employees WHERE user_id=account AND id<>employee) THEN RAISE EXCEPTION 'Choose an unlinked staff account'; END IF;
UPDATE public.employees SET user_id=account WHERE id=employee AND user_id IS NULL;
IF NOT FOUND THEN RAISE EXCEPTION 'Employee account already linked'; END IF; END $$;
REVOKE ALL ON FUNCTION public.hr_link_employee(uuid,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.hr_link_employee(uuid,uuid) TO authenticated;
ALTER POLICY payroll_item_read ON public.payroll_items USING(public.is_admin(auth.uid()) OR (user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.payroll_runs r WHERE r.id=run_id AND r.status='paid')));
ALTER POLICY payroll_runs_read ON public.payroll_runs USING(public.is_admin(auth.uid()) OR (status='paid' AND EXISTS(SELECT 1 FROM public.employees e WHERE e.user_id=auth.uid())));