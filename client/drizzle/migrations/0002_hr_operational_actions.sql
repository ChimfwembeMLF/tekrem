CREATE OR REPLACE FUNCTION public.hr_workdays(a date,b date) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT count(*)::integer FROM generate_series(a::timestamp,b::timestamp,interval '1 day') d WHERE extract(isodow FROM d)<6 $$;
CREATE OR REPLACE FUNCTION public.hr_guard_time() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE uid uuid; dt date; st text; BEGIN
uid:=CASE WHEN TG_OP='DELETE' THEN OLD.user_id ELSE NEW.user_id END; dt:=CASE WHEN TG_OP='DELETE' THEN OLD.work_date ELSE NEW.work_date END;
IF current_setting('app.hr_action',true)='review' THEN RETURN NEW; END IF;
IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff access required'; END IF;
PERFORM 1 FROM public.employees WHERE user_id=uid FOR UPDATE;
IF TG_OP='UPDATE' AND (NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.work_date IS DISTINCT FROM OLD.work_date OR NEW.approved IS DISTINCT FROM OLD.approved) THEN RAISE EXCEPTION 'Use the weekly approval workflow'; END IF;
SELECT status INTO st FROM public.hr_weeks WHERE user_id=uid AND week_start=date_trunc('week',dt)::date;
IF st IN ('submitted','approved') THEN RAISE EXCEPTION 'This week is locked'; END IF;
IF TG_OP<>'DELETE' THEN
IF NEW.hours<=0 OR NEW.hours>24 OR NEW.work_date>current_date OR (TG_OP='INSERT' AND NEW.approved) THEN RAISE EXCEPTION 'Log valid hours before submitting for approval'; END IF;
IF (SELECT coalesce(sum(hours),0) FROM public.timesheets WHERE user_id=uid AND work_date=dt AND id<>NEW.id)+NEW.hours>24 THEN RAISE EXCEPTION 'Daily hours cannot exceed 24'; END IF;
END IF; IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
CREATE TRIGGER hr_guard_timesheet BEFORE INSERT OR UPDATE OR DELETE ON public.timesheets FOR EACH ROW EXECUTE FUNCTION public.hr_guard_time();
CREATE OR REPLACE FUNCTION public.hr_guard_leave() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF current_setting('app.hr_action',true) IS DISTINCT FROM 'leave' THEN RAISE EXCEPTION 'Use the leave request and approval workflow'; END IF;
IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Cancel leave instead of deleting history'; END IF; RETURN NEW; END $$;
CREATE TRIGGER hr_guard_leave BEFORE INSERT OR UPDATE OR DELETE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.hr_guard_leave();
CREATE OR REPLACE FUNCTION public.hr_action(action text,p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); adm boolean; eid uuid; w date; r public.hr_weeks; l public.leave_requests; run public.payroll_runs; n integer; used numeric; entitlement numeric; x uuid; item public.payroll_items;
BEGIN
IF uid IS NULL OR NOT public.is_staff(uid) THEN RAISE EXCEPTION 'Staff access required'; END IF; adm:=public.is_admin(uid);
IF action IN ('onboard','employment','review_week','review_leave','payroll_create','payroll_adjust','payroll_approve','payroll_pay') AND NOT adm THEN RAISE EXCEPTION 'HR administrator access required'; END IF;
IF action='onboard' THEN
IF nullif(trim(p->>'full_name'),'') IS NULL OR coalesce((p->>'salary')::numeric,-1)<0 OR coalesce((p->>'annual_leave_days')::numeric,-1)<0 THEN RAISE EXCEPTION 'Check employee name, salary and leave entitlement'; END IF;
IF nullif(p->>'user_id','') IS NOT NULL AND (NOT public.is_staff((p->>'user_id')::uuid) OR EXISTS(SELECT 1 FROM public.employees WHERE user_id=(p->>'user_id')::uuid)) THEN RAISE EXCEPTION 'Choose an unlinked staff account'; END IF;
INSERT INTO public.employees(employee_number,full_name,email,user_id,department,job_title,hire_date,salary,annual_leave_days,employment_status) VALUES('EMP-'||substr(gen_random_uuid()::text,1,8),trim(p->>'full_name'),p->>'email',nullif(p->>'user_id','')::uuid,p->>'department',p->>'job_title',(p->>'hire_date')::date,(p->>'salary')::numeric,(p->>'annual_leave_days')::numeric,'probation') RETURNING id INTO x;
ELSIF action='employment' THEN
IF p->>'status' NOT IN ('active','terminated') THEN RAISE EXCEPTION 'Invalid transition'; END IF;
UPDATE public.employees SET employment_status=(p->>'status')::public.employment_status WHERE id=(p->>'id')::uuid AND employment_status IN ('probation','active','suspended');
ELSIF action='log_time' THEN
SELECT id INTO eid FROM public.employees WHERE user_id=uid AND employment_status IN ('active','probation'); IF eid IS NULL THEN RAISE EXCEPTION 'HR must link an active employee record to your account first'; END IF;
IF nullif(trim(p->>'description'),'') IS NULL THEN RAISE EXCEPTION 'Describe the work performed'; END IF;
IF nullif(p->>'task_id','') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.tasks WHERE id=(p->>'task_id')::uuid AND project_id=nullif(p->>'project_id','')::uuid) THEN RAISE EXCEPTION 'Task must belong to the selected project'; END IF;
INSERT INTO public.timesheets(user_id,employee_id,work_date,hours,project_id,task_id,description,billable,approved) VALUES(uid,eid,(p->>'work_date')::date,(p->>'hours')::numeric,nullif(p->>'project_id','')::uuid,nullif(p->>'task_id','')::uuid,p->>'description',coalesce((p->>'billable')::boolean,false),false) RETURNING id INTO x;
ELSIF action='remove_time' THEN DELETE FROM public.timesheets WHERE id=(p->>'id')::uuid AND user_id=uid;
ELSIF action='submit_week' THEN
w:=(p->>'week_start')::date; IF w<>date_trunc('week',w)::date THEN RAISE EXCEPTION 'Week must start Monday'; END IF;
PERFORM 1 FROM public.employees WHERE user_id=uid FOR UPDATE;
IF NOT EXISTS(SELECT 1 FROM public.timesheets WHERE user_id=uid AND work_date BETWEEN w AND w+6) THEN RAISE EXCEPTION 'Log hours before submitting'; END IF;
INSERT INTO public.hr_weeks(user_id,week_start,status,submitted_at) VALUES(uid,w,'submitted',now()) ON CONFLICT(user_id,week_start) DO UPDATE SET status='submitted',submitted_at=now(),note=NULL WHERE hr_weeks.status IN ('draft','returned'); IF NOT FOUND THEN RAISE EXCEPTION 'Week already submitted'; END IF;
PERFORM public.notify_roles(ARRAY['super_admin','managing_director']::public.app_role[],'Timesheet awaiting review',w::text,'/app/hr','hr');
ELSIF action='review_week' THEN
SELECT * INTO r FROM public.hr_weeks WHERE id=(p->>'id')::uuid FOR UPDATE;
IF r.status IS DISTINCT FROM 'submitted' OR r.user_id=uid OR p->>'decision' NOT IN ('approved','returned') THEN RAISE EXCEPTION 'Review another employee’s submitted week'; END IF;
IF p->>'decision'='returned' AND nullif(trim(p->>'note'),'') IS NULL THEN RAISE EXCEPTION 'Explain the correction required'; END IF;
PERFORM set_config('app.hr_action','review',true);
UPDATE public.hr_weeks SET status=p->>'decision',note=p->>'note',reviewed_by=uid,reviewed_at=now() WHERE id=r.id;
UPDATE public.timesheets SET approved=(p->>'decision'='approved') WHERE user_id=r.user_id AND work_date BETWEEN r.week_start AND r.week_start+6;
PERFORM public.notify_user(r.user_id,'Timesheet '||(p->>'decision'),p->>'note','/app/time','hr');
ELSIF action='request_leave' THEN
PERFORM set_config('app.hr_action','leave',true);
SELECT id,annual_leave_days INTO eid,entitlement FROM public.employees WHERE user_id=uid AND employment_status IN ('active','probation') FOR UPDATE;
IF eid IS NULL THEN RAISE EXCEPTION 'An active linked employee record is required'; END IF;
IF (p->>'end_date')::date<(p->>'start_date')::date OR extract(year FROM (p->>'end_date')::date)<>extract(year FROM (p->>'start_date')::date) THEN RAISE EXCEPTION 'Choose a date range within one calendar year'; END IF;
IF p->>'leave_type' NOT IN ('annual','sick','maternity','paternity','compassionate','unpaid') THEN RAISE EXCEPTION 'Invalid leave type'; END IF;
n:=public.hr_workdays((p->>'start_date')::date,(p->>'end_date')::date); IF n=0 THEN RAISE EXCEPTION 'Select at least one weekday'; END IF;
IF EXISTS(SELECT 1 FROM public.leave_requests WHERE user_id=uid AND status IN ('pending','approved') AND start_date<=(p->>'end_date')::date AND end_date>=(p->>'start_date')::date) THEN RAISE EXCEPTION 'Dates overlap an existing request'; END IF;
SELECT coalesce(sum(days),0) INTO used FROM public.leave_requests WHERE employee_id=eid AND leave_type='annual' AND status IN ('pending','approved') AND extract(year FROM start_date)=extract(year FROM (p->>'start_date')::date);
IF p->>'leave_type'='annual' AND used+n>entitlement THEN RAISE EXCEPTION 'Annual leave entitlement exceeded'; END IF;
INSERT INTO public.leave_requests(employee_id,user_id,leave_type,start_date,end_date,days,reason,status) VALUES(eid,uid,p->>'leave_type',(p->>'start_date')::date,(p->>'end_date')::date,n,p->>'reason','pending') RETURNING id INTO x;
PERFORM public.notify_roles(ARRAY['super_admin','managing_director']::public.app_role[],'Leave awaiting review',p->>'reason','/app/hr','hr');
ELSIF action IN ('review_leave','cancel_leave') THEN
PERFORM set_config('app.hr_action','leave',true); SELECT * INTO l FROM public.leave_requests WHERE id=(p->>'id')::uuid FOR UPDATE;
IF action='cancel_leave' THEN
IF l.user_id IS DISTINCT FROM uid OR l.status NOT IN ('pending','approved') OR l.start_date<=current_date THEN RAISE EXCEPTION 'Only your future leave can be cancelled'; END IF; UPDATE public.leave_requests SET status='cancelled' WHERE id=l.id;
ELSE
IF l.status IS DISTINCT FROM 'pending' OR l.user_id=uid OR p->>'decision' NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Review another employee’s pending leave'; END IF;
UPDATE public.leave_requests SET status=(p->>'decision')::public.leave_status,decision_note=p->>'note',decided_by=uid,decided_at=now() WHERE id=l.id;
PERFORM public.notify_user(l.user_id,'Leave '||(p->>'decision'),p->>'note','/app/hr','hr'); END IF;
ELSIF action='payroll_create' THEN
w:=date_trunc('month',(p->>'period')::date)::date;
IF EXISTS(SELECT 1 FROM public.timesheets t JOIN public.employees e ON e.user_id=t.user_id WHERE t.work_date>=w AND t.work_date<w+interval '1 month' AND NOT t.approved AND e.employment_status IN ('active','probation')) THEN RAISE EXCEPTION 'Approve logged hours for this month before payroll'; END IF;
IF EXISTS(SELECT 1 FROM public.employees WHERE employment_status IN ('active','probation') AND (salary IS NULL OR salary<0)) THEN RAISE EXCEPTION 'Set employee salaries first'; END IF;
INSERT INTO public.payroll_runs(period,created_by) VALUES(w,uid) RETURNING id INTO x;
INSERT INTO public.payroll_items(run_id,employee_id,user_id,employee_name,basic_pay,approved_hours) SELECT x,e.id,e.user_id,e.full_name,e.salary,coalesce((SELECT sum(t.hours) FROM public.timesheets t WHERE t.user_id=e.user_id AND t.approved AND t.work_date>=w AND t.work_date<w+interval '1 month'),0) FROM public.employees e WHERE e.employment_status IN ('active','probation'); IF NOT FOUND THEN RAISE EXCEPTION 'Onboard employees before payroll'; END IF;
ELSIF action='payroll_adjust' THEN
SELECT * INTO item FROM public.payroll_items WHERE id=(p->>'id')::uuid; SELECT * INTO run FROM public.payroll_runs WHERE id=item.run_id FOR UPDATE;
IF run.status IS DISTINCT FROM 'draft' THEN RAISE EXCEPTION 'Only draft payroll can be adjusted'; END IF;
IF coalesce((p->>'allowance')::numeric,-1)<0 OR coalesce((p->>'deductions')::numeric,-1)<0 OR (p->>'deductions')::numeric>item.basic_pay+(p->>'allowance')::numeric OR nullif(trim(p->>'note'),'') IS NULL THEN RAISE EXCEPTION 'Check adjustments and provide a reason'; END IF;
UPDATE public.payroll_items SET allowance=(p->>'allowance')::numeric,deductions=(p->>'deductions')::numeric,adjustment_note=p->>'note' WHERE id=item.id;
ELSIF action IN ('payroll_approve','payroll_pay') THEN
SELECT * INTO run FROM public.payroll_runs WHERE id=(p->>'id')::uuid FOR UPDATE;
IF action='payroll_approve' THEN
IF run.status IS DISTINCT FROM 'draft' OR run.created_by=uid THEN RAISE EXCEPTION 'A different HR administrator must approve draft payroll'; END IF;
UPDATE public.payroll_runs SET status='approved',approved_by=uid,approved_at=now() WHERE id=run.id;
ELSE
IF run.status IS DISTINCT FROM 'approved' OR nullif(trim(p->>'reference'),'') IS NULL THEN RAISE EXCEPTION 'Approved payroll and payment reference required'; END IF;
UPDATE public.payroll_runs SET status='paid',paid_at=now(),payment_reference=p->>'reference' WHERE id=run.id;
FOR item IN SELECT * FROM public.payroll_items WHERE run_id=run.id AND user_id IS NOT NULL LOOP PERFORM public.notify_user(item.user_id,'Payslip available',run.period::text,'/app/hr','hr'); END LOOP; END IF;
ELSE RAISE EXCEPTION 'Unknown HR action'; END IF; RETURN jsonb_build_object('id',x); END $$;
REVOKE ALL ON FUNCTION public.hr_action(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.hr_action(text,jsonb) TO authenticated;