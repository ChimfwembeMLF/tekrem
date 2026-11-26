ALTER TABLE public.payroll_settings
  ADD COLUMN napsa_rate numeric NOT NULL DEFAULT 5,
  ADD COLUMN napsa_ceiling numeric NOT NULL DEFAULT 28920.30,
  ADD COLUMN nhima_rate numeric NOT NULL DEFAULT 1,
  ADD COLUMN standard_week_hours numeric NOT NULL DEFAULT 40,
  ADD COLUMN paye_bands jsonb NOT NULL DEFAULT '[{"upto":5100,"rate":0},{"upto":7100,"rate":20},{"upto":9200,"rate":30},{"upto":null,"rate":37}]';
INSERT INTO public.payroll_settings(id) VALUES (true) ON CONFLICT DO NOTHING;

ALTER TABLE public.payroll_items
  ADD COLUMN overtime_hours numeric NOT NULL DEFAULT 0,
  ADD COLUMN rest_day_hours numeric NOT NULL DEFAULT 0,
  ADD COLUMN overtime_pay numeric NOT NULL DEFAULT 0,
  ADD COLUMN gross_pay numeric NOT NULL DEFAULT 0,
  ADD COLUMN paye numeric NOT NULL DEFAULT 0,
  ADD COLUMN napsa_employee numeric NOT NULL DEFAULT 0,
  ADD COLUMN napsa_employer numeric NOT NULL DEFAULT 0,
  ADD COLUMN nhima_employee numeric NOT NULL DEFAULT 0,
  ADD COLUMN nhima_employer numeric NOT NULL DEFAULT 0,
  ADD COLUMN net_pay numeric NOT NULL DEFAULT 0;
COMMENT ON COLUMN public.payroll_items.deductions IS 'Other (non-statutory) deductions entered by HR';

CREATE OR REPLACE FUNCTION public.hr_paye(taxable numeric, bands jsonb) RETURNS numeric LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE b jsonb; lower numeric := 0; tax numeric := 0; upper numeric;
BEGIN
  FOR b IN SELECT * FROM jsonb_array_elements(bands) LOOP
    upper := nullif(b->>'upto','')::numeric;
    IF taxable > lower THEN tax := tax + (least(taxable, coalesce(upper, taxable)) - lower) * (b->>'rate')::numeric / 100; END IF;
    EXIT WHEN upper IS NULL OR taxable <= upper;
    lower := upper;
  END LOOP;
  RETURN round(tax, 2);
END $$;

CREATE OR REPLACE FUNCTION public.hr_calc_payslip() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.payroll_settings; per date; hourly numeric; ot numeric := 0; rest numeric := 0; insurable numeric;
BEGIN
  SELECT * INTO s FROM public.payroll_settings WHERE id; 
  SELECT period INTO per FROM public.payroll_runs WHERE id = NEW.run_id;
  IF NEW.user_id IS NOT NULL THEN
    SELECT coalesce(sum(greatest(0, wk - s.overtime_after_hours)),0) INTO ot FROM (
      SELECT date_trunc('week', work_date) w, sum(hours) wk FROM public.timesheets
      WHERE user_id = NEW.user_id AND approved AND work_date >= per AND work_date < per + interval '1 month' AND extract(isodow FROM work_date) < 6 GROUP BY 1) x;
    SELECT coalesce(sum(hours),0) INTO rest FROM public.timesheets
      WHERE user_id = NEW.user_id AND approved AND work_date >= per AND work_date < per + interval '1 month' AND extract(isodow FROM work_date) >= 6;
  END IF;
  hourly := NEW.basic_pay * 12 / (52 * s.standard_week_hours);
  NEW.overtime_hours := ot; NEW.rest_day_hours := rest;
  NEW.overtime_pay := round(hourly * (ot * s.overtime_rate + rest * s.rest_day_rate), 2);
  NEW.gross_pay := NEW.basic_pay + NEW.allowance + NEW.overtime_pay;
  NEW.paye := public.hr_paye(NEW.gross_pay, s.paye_bands);
  insurable := least(NEW.gross_pay, s.napsa_ceiling);
  NEW.napsa_employee := round(insurable * s.napsa_rate / 100, 2);
  NEW.napsa_employer := NEW.napsa_employee;
  NEW.nhima_employee := round(NEW.basic_pay * s.nhima_rate / 100, 2);
  NEW.nhima_employer := NEW.nhima_employee;
  NEW.net_pay := NEW.gross_pay - NEW.paye - NEW.napsa_employee - NEW.nhima_employee - NEW.deductions;
  IF NEW.net_pay < 0 THEN RAISE EXCEPTION 'Deductions exceed pay for %', NEW.employee_name; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payroll_items_calc BEFORE INSERT OR UPDATE OF basic_pay, allowance, deductions, approved_hours ON public.payroll_items FOR EACH ROW EXECUTE FUNCTION public.hr_calc_payslip();
UPDATE public.payroll_items SET deductions = deductions;

CREATE TABLE public.finance_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_date date NOT NULL DEFAULT current_date,
  description text NOT NULL,
  amount numeric NOT NULL,
  kind text NOT NULL CHECK (kind IN ('salary','statutory','manual')),
  status text NOT NULL DEFAULT 'posted' CHECK (status IN ('posted','due')),
  payroll_run_id uuid REFERENCES public.payroll_runs(id),
  employee_id uuid REFERENCES public.employees(id),
  reference text,
  created_by uuid,
  posted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.finance_ledger TO authenticated;
GRANT ALL ON public.finance_ledger TO service_role;
ALTER TABLE public.finance_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read ledger" ON public.finance_ledger FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.trg_payroll_post_ledger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i record; label text := to_char(NEW.period, 'Mon YYYY');
BEGIN
  IF NEW.status = 'paid' AND OLD.status IS DISTINCT FROM 'paid' THEN
    IF NOT EXISTS (SELECT 1 FROM public.payroll_settings WHERE id AND opening_bank_balance IS NOT NULL) THEN
      RAISE EXCEPTION 'Enter the company opening bank balance in Payroll setup first';
    END IF;
    FOR i IN SELECT * FROM public.payroll_items WHERE run_id = NEW.id LOOP
      INSERT INTO public.finance_ledger(entry_date, description, amount, kind, payroll_run_id, employee_id, reference, created_by, posted_at)
      VALUES (current_date, 'Net salary · ' || i.employee_name || ' · ' || label, -i.net_pay, 'salary', NEW.id, i.employee_id, NEW.payment_reference, auth.uid(), now());
    END LOOP;
    INSERT INTO public.finance_ledger(entry_date, description, amount, kind, status, payroll_run_id, created_by)
    SELECT current_date, d, -a, 'statutory', 'due', NEW.id, auth.uid() FROM (VALUES
      ('PAYE to ZRA · ' || label, (SELECT sum(paye) FROM public.payroll_items WHERE run_id = NEW.id)),
      ('NAPSA (employee + company) · ' || label, (SELECT sum(napsa_employee + napsa_employer) FROM public.payroll_items WHERE run_id = NEW.id)),
      ('NHIMA (employee + company) · ' || label, (SELECT sum(nhima_employee + nhima_employer) FROM public.payroll_items WHERE run_id = NEW.id))
    ) v(d, a) WHERE a > 0;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payroll_runs_post_ledger AFTER UPDATE OF status ON public.payroll_runs FOR EACH ROW EXECUTE FUNCTION public.trg_payroll_post_ledger();

CREATE OR REPLACE FUNCTION public.finance_remit(entry uuid, ref text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF nullif(trim(ref), '') IS NULL THEN RAISE EXCEPTION 'Payment reference required'; END IF;
  UPDATE public.finance_ledger SET status = 'posted', reference = ref, posted_at = now(), entry_date = current_date WHERE id = entry AND status = 'due';
  IF NOT FOUND THEN RAISE EXCEPTION 'This remittance is not due'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.finance_remit(uuid, text) FROM anon;