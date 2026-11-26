
-- ============ Notification helper ============
CREATE OR REPLACE FUNCTION public.notify_roles(_roles app_role[], _title text, _body text, _link text, _category text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, body, link, category, read)
  SELECT DISTINCT ur.user_id, _title, _body, _link, _category, false
  FROM public.user_roles ur
  WHERE ur.role = ANY(_roles);
END; $$;

REVOKE ALL ON FUNCTION public.notify_roles(app_role[], text, text, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_user(_user_id uuid, _title text, _body text, _link text, _category text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user_id IS NULL THEN RETURN; END IF;
  INSERT INTO public.notifications (user_id, title, body, link, category, read)
  VALUES (_user_id, _title, _body, _link, _category, false);
END; $$;

REVOKE ALL ON FUNCTION public.notify_user(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;

-- ============ Approvals ============
CREATE OR REPLACE FUNCTION public.trg_notify_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','creative_director']::app_role[],
      'Approval requested: ' || NEW.title,
      'Version ' || NEW.version || ' is awaiting review.',
      '/app/design', 'approval');
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','creative_director','graphic_designer','brand_specialist']::app_role[],
      'Approval ' || replace(NEW.status::text,'_',' ') || ': ' || NEW.title,
      COALESCE(NEW.feedback, 'Status updated to ' || replace(NEW.status::text,'_',' ') || '.'),
      '/app/design', 'approval');
    PERFORM public.notify_user(NEW.requested_by,
      'Your approval request was ' || replace(NEW.status::text,'_',' '),
      NEW.title, '/app/design', 'approval');
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_approvals_notify ON public.approvals;
CREATE TRIGGER trg_approvals_notify AFTER INSERT OR UPDATE ON public.approvals
FOR EACH ROW EXECUTE FUNCTION public.trg_notify_approval();

-- ============ Project status ============
CREATE OR REPLACE FUNCTION public.trg_notify_project_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','creative_director','production_manager','sales_executive']::app_role[],
      'Project ' || NEW.code || ' is now ' || replace(NEW.status::text,'_',' '),
      NEW.name, '/app/projects', 'project');
    PERFORM public.notify_user(NEW.manager_id,
      'Project ' || NEW.code || ' status changed', NEW.name, '/app/projects', 'project');
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_projects_notify ON public.projects;
CREATE TRIGGER trg_projects_notify AFTER UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.trg_notify_project_status();

-- ============ Production job status ============
CREATE OR REPLACE FUNCTION public.trg_notify_job_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','production_manager','print_operator','machine_operator']::app_role[],
      'Job ' || NEW.job_number || ' → ' || replace(NEW.status::text,'_',' '),
      NEW.title, '/app/production', 'production');
    PERFORM public.notify_user(NEW.operator_id,
      'Job ' || NEW.job_number || ' status changed', NEW.title, '/app/production', 'production');
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_jobs_notify ON public.production_jobs;
CREATE TRIGGER trg_jobs_notify AFTER UPDATE ON public.production_jobs
FOR EACH ROW EXECUTE FUNCTION public.trg_notify_job_status();

-- ============ Invoice status ============
CREATE OR REPLACE FUNCTION public.trg_notify_invoice_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','finance_officer','sales_executive']::app_role[],
      'Invoice ' || NEW.invoice_number || ' is ' || replace(NEW.status::text,'_',' '),
      'Total ' || NEW.currency || ' ' || NEW.total || ' · paid ' || NEW.amount_paid,
      '/app/finance/invoices/' || NEW.id, 'finance');
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_invoices_notify ON public.invoices;
CREATE TRIGGER trg_invoices_notify AFTER UPDATE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.trg_notify_invoice_status();

-- ============ Stock movements adjust inventory ============
CREATE OR REPLACE FUNCTION public.apply_stock_movement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE delta numeric := 0; old_delta numeric := 0;
BEGIN
  IF TG_OP IN ('INSERT','UPDATE') THEN
    delta := CASE NEW.movement_type
      WHEN 'in' THEN NEW.quantity
      WHEN 'out' THEN -NEW.quantity
      WHEN 'waste' THEN -NEW.quantity
      ELSE NEW.quantity END;
  END IF;
  IF TG_OP IN ('UPDATE','DELETE') THEN
    old_delta := CASE OLD.movement_type
      WHEN 'in' THEN OLD.quantity
      WHEN 'out' THEN -OLD.quantity
      WHEN 'waste' THEN -OLD.quantity
      ELSE OLD.quantity END;
    UPDATE public.inventory_items SET quantity = quantity - old_delta WHERE id = OLD.inventory_item_id;
  END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN
    UPDATE public.inventory_items SET quantity = quantity + delta WHERE id = NEW.inventory_item_id;
    -- low stock alert
    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','inventory_officer','production_manager']::app_role[],
      'Low stock: ' || i.name,
      'On hand ' || i.quantity || ' ' || i.unit || ' (reorder level ' || i.reorder_level || ')',
      '/app/inventory', 'inventory')
    FROM public.inventory_items i
    WHERE i.id = NEW.inventory_item_id AND i.quantity <= i.reorder_level;
    RETURN NEW;
  END IF;
  RETURN OLD;
END; $$;

DROP TRIGGER IF EXISTS trg_stock_movement_apply ON public.stock_movements;
CREATE TRIGGER trg_stock_movement_apply AFTER INSERT OR UPDATE OR DELETE ON public.stock_movements
FOR EACH ROW EXECUTE FUNCTION public.apply_stock_movement();

-- ============ PO receiving creates stock movements ============
CREATE OR REPLACE FUNCTION public.trg_po_received()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'received' AND OLD.status IS DISTINCT FROM 'received' THEN
    INSERT INTO public.stock_movements (inventory_item_id, movement_type, quantity, reference, notes, created_by)
    SELECT poi.inventory_item_id, 'in', poi.quantity, NEW.po_number, 'Auto receipt from purchase order', NEW.created_by
    FROM public.purchase_order_items poi
    WHERE poi.purchase_order_id = NEW.id AND poi.inventory_item_id IS NOT NULL;

    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','inventory_officer','finance_officer']::app_role[],
      'Purchase order ' || NEW.po_number || ' received',
      'Stock levels have been updated automatically.', '/app/procurement/' || NEW.id, 'procurement');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.notify_roles(
      ARRAY['super_admin','managing_director','inventory_officer']::app_role[],
      'Purchase order ' || NEW.po_number || ' is ' || replace(NEW.status::text,'_',' '),
      NULL, '/app/procurement/' || NEW.id, 'procurement');
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_po_received ON public.supplier_purchase_orders;
CREATE TRIGGER trg_po_received AFTER UPDATE ON public.supplier_purchase_orders
FOR EACH ROW EXECUTE FUNCTION public.trg_po_received();

-- ============ Recalculate PO total ============
CREATE OR REPLACE FUNCTION public.recalc_po_total()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE po uuid := COALESCE(NEW.purchase_order_id, OLD.purchase_order_id);
BEGIN
  UPDATE public.supplier_purchase_orders p
  SET total = COALESCE((SELECT sum(line_total) FROM public.purchase_order_items WHERE purchase_order_id = po), 0)
  WHERE p.id = po;
  RETURN COALESCE(NEW, OLD);
END; $$;

DROP TRIGGER IF EXISTS trg_po_items_total ON public.purchase_order_items;
CREATE TRIGGER trg_po_items_total AFTER INSERT OR UPDATE OR DELETE ON public.purchase_order_items
FOR EACH ROW EXECUTE FUNCTION public.recalc_po_total();

-- ============ Recalculate invoice totals ============
CREATE OR REPLACE FUNCTION public.recalc_invoice_totals()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv uuid := COALESCE(NEW.invoice_id, OLD.invoice_id); sub numeric;
BEGIN
  SELECT COALESCE(sum(line_total),0) INTO sub FROM public.invoice_items WHERE invoice_id = inv;
  UPDATE public.invoices
  SET subtotal = sub,
      tax_amount = round((sub - discount) * tax_rate / 100.0, 2),
      total = round((sub - discount) + (sub - discount) * tax_rate / 100.0, 2)
  WHERE id = inv;
  RETURN COALESCE(NEW, OLD);
END; $$;

DROP TRIGGER IF EXISTS trg_invoice_items_total ON public.invoice_items;
CREATE TRIGGER trg_invoice_items_total AFTER INSERT OR UPDATE OR DELETE ON public.invoice_items
FOR EACH ROW EXECUTE FUNCTION public.recalc_invoice_totals();

-- ============ Payments reconciliation ============
CREATE OR REPLACE FUNCTION public.reconcile_invoice_payments()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv uuid := COALESCE(NEW.invoice_id, OLD.invoice_id); paid numeric; rec record;
BEGIN
  IF inv IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;
  SELECT COALESCE(sum(amount),0) INTO paid FROM public.payments WHERE invoice_id = inv;
  SELECT * INTO rec FROM public.invoices WHERE id = inv;
  UPDATE public.invoices
  SET amount_paid = paid,
      status = CASE
        WHEN rec.status IN ('void','draft') THEN rec.status
        WHEN paid >= rec.total AND rec.total > 0 THEN 'paid'::invoice_status
        WHEN paid > 0 THEN 'partial'::invoice_status
        WHEN rec.due_date IS NOT NULL AND rec.due_date < current_date THEN 'overdue'::invoice_status
        ELSE rec.status END
  WHERE id = inv;
  RETURN COALESCE(NEW, OLD);
END; $$;

DROP TRIGGER IF EXISTS trg_payments_reconcile ON public.payments;
CREATE TRIGGER trg_payments_reconcile AFTER INSERT OR UPDATE OR DELETE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.reconcile_invoice_payments();
