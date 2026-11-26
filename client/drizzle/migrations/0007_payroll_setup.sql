CREATE TABLE public.salary_bands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade text NOT NULL,
  name text NOT NULL,
  min_salary numeric NOT NULL CHECK (min_salary >= 0),
  max_salary numeric NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CHECK (max_salary >= min_salary)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.salary_bands TO authenticated;
GRANT ALL ON public.salary_bands TO service_role;
ALTER TABLE public.salary_bands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read bands" ON public.salary_bands FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Admins manage bands" ON public.salary_bands FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TABLE public.payroll_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  overtime_after_hours numeric NOT NULL DEFAULT 48 CHECK (overtime_after_hours > 0),
  overtime_rate numeric NOT NULL DEFAULT 1.5 CHECK (overtime_rate >= 1.5),
  rest_day_rate numeric NOT NULL DEFAULT 2 CHECK (rest_day_rate >= 2),
  bank_account_name text,
  opening_bank_balance numeric,
  opening_balance_date date,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.payroll_settings TO authenticated;
GRANT ALL ON public.payroll_settings TO service_role;
ALTER TABLE public.payroll_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read payroll settings" ON public.payroll_settings FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins insert payroll settings" ON public.payroll_settings FOR INSERT TO authenticated WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins update payroll settings" ON public.payroll_settings FOR UPDATE TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER salary_bands_updated BEFORE UPDATE ON public.salary_bands FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER payroll_settings_updated BEFORE UPDATE ON public.payroll_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();