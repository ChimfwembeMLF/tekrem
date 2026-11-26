DO $$ DECLARE t text; BEGIN
FOREACH t IN ARRAY ARRAY['client_assets','maintenance_schedules','print_runs','tasks','invoices','projects','leads','production_jobs','clients','quotes','suppliers','supplier_purchase_orders','support_tickets','machines','workstations','design_briefs','approvals','inventory_items','expenses','payments'] LOOP
EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS archived_at timestamptz', t);
END LOOP; END $$;