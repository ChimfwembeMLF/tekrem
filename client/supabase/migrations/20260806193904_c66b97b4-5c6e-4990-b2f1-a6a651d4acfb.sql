
DO $$
DECLARE f record;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef
      AND p.proname IN ('notify_roles','notify_user','trg_notify_approval','trg_notify_project_status',
        'trg_notify_job_status','trg_notify_invoice_status','apply_stock_movement','trg_po_received',
        'recalc_po_total','recalc_invoice_totals','reconcile_invoice_payments','handle_new_user')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
  END LOOP;
END $$;
