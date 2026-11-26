CREATE OR REPLACE FUNCTION public.hr_validate_payroll_transition() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.status='approved' AND OLD.status='draft' THEN
IF EXISTS(SELECT 1 FROM public.payroll_items WHERE run_id=NEW.id AND adjustment_note IS NULL) THEN RAISE EXCEPTION 'Review pay and record a deduction breakdown for every employee before approval'; END IF;
IF EXISTS(SELECT 1 FROM public.timesheets t JOIN public.payroll_items i ON i.user_id=t.user_id AND i.run_id=NEW.id WHERE t.work_date>=NEW.period AND t.work_date<NEW.period+interval '1 month' AND NOT t.approved) THEN RAISE EXCEPTION 'Approve all month hours before approving payroll'; END IF;
UPDATE public.payroll_items i SET approved_hours=coalesce((SELECT sum(t.hours) FROM public.timesheets t WHERE t.user_id=i.user_id AND t.work_date>=NEW.period AND t.work_date<NEW.period+interval '1 month' AND t.approved),0) WHERE i.run_id=NEW.id;
END IF; RETURN NEW; END $$;
CREATE TRIGGER hr_payroll_review BEFORE UPDATE ON public.payroll_runs FOR EACH ROW EXECUTE FUNCTION public.hr_validate_payroll_transition();
CREATE OR REPLACE FUNCTION public.hr_leave_payroll_lock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF EXISTS(SELECT 1 FROM public.payroll_items i JOIN public.payroll_runs r ON r.id=i.run_id WHERE i.user_id=NEW.user_id AND r.status IN ('approved','paid') AND NEW.start_date<r.period+interval '1 month' AND NEW.end_date>=r.period) THEN RAISE EXCEPTION 'Leave included in approved payroll requires a separately reviewed payroll correction'; END IF; RETURN NEW; END $$;
CREATE TRIGGER hr_leave_payroll_lock BEFORE INSERT OR UPDATE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.hr_leave_payroll_lock();