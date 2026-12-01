-- Maxim Thermal Engineering — Radiator Factory ERP
-- Migration 002: Role-Based Access Control (RBAC), Immutable Ledgers & Atomic ACID RPCs

-- 1. Operator Roles Table
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'billing_clerk', 'godam_keeper')),
  full_name TEXT NOT NULL DEFAULT '',
  assigned_godam TEXT CHECK (assigned_godam IN ('G1', 'G2', 'G3', 'G4', 'G5')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE POLICY "Users read own role or owner reads all"
  ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.get_user_role() = 'owner');

CREATE POLICY "Only owners manage roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.get_user_role() = 'owner')
  WITH CHECK (public.get_user_role() = 'owner');

-- 2. Supplier Accounts Payable, Shift Closings & Inbound Batches
CREATE TABLE IF NOT EXISTS public.supplier_payables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Lahore',
  phone TEXT NOT NULL DEFAULT '',
  total_billed NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_billed >= 0),
  total_paid NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_paid >= 0),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shift_closings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_date DATE NOT NULL,
  operator_name TEXT NOT NULL,
  expected_cash NUMERIC(14, 2) NOT NULL,
  counted_cash NUMERIC(14, 2) NOT NULL CHECK (counted_cash >= 0),
  variance NUMERIC(14, 2) NOT NULL,
  bank_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  closed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inbound_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  target_godam TEXT NOT NULL CHECK (target_godam IN ('G1', 'G2', 'G3', 'G4', 'G5')),
  qty INTEGER NOT NULL CHECK (qty > 0),
  eta_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'In Transit' CHECK (status IN ('In Transit', 'Received', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.supplier_payables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_closings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbound_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read supplier_payables" ON public.supplier_payables FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers and owners manage supplier_payables"
  ON public.supplier_payables FOR ALL TO authenticated
  USING (public.get_user_role() IN ('owner', 'manager'))
  WITH CHECK (public.get_user_role() IN ('owner', 'manager'));

CREATE POLICY "Authenticated read shift_closings" ON public.shift_closings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated insert shift_closings"
  ON public.shift_closings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = closed_by);

CREATE POLICY "Authenticated read inbound_transfers" ON public.inbound_transfers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Godam/Manager/Owner manage inbound_transfers"
  ON public.inbound_transfers FOR ALL TO authenticated
  USING (public.get_user_role() IN ('owner', 'manager', 'godam_keeper'))
  WITH CHECK (public.get_user_role() IN ('owner', 'manager', 'godam_keeper'));

-- 3. Immutable Audit Ledger Trigger (No silent UPDATE/DELETE of posted financial history)
CREATE OR REPLACE FUNCTION public.prevent_financial_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit Lock: Posted ledger entries and invoices are append-only. Issue a reversal or credit entry instead.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_immutable_ledger_entries ON public.ledger_entries;
CREATE TRIGGER trg_immutable_ledger_entries
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW EXECUTE FUNCTION public.prevent_financial_mutation();

DROP TRIGGER IF EXISTS trg_immutable_invoices ON public.invoices;
CREATE TRIGGER trg_immutable_invoices
  BEFORE UPDATE OR DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_financial_mutation();

-- 4. Atomic Multi-Godam Godam Transfer RPC (Locks source and target rows)
CREATE OR REPLACE FUNCTION public.transfer_godam_atomic(
  p_product_id UUID,
  p_from_godam TEXT,
  p_to_godam TEXT,
  p_qty INTEGER
)
RETURNS JSONB AS $$
DECLARE
  v_avail INTEGER;
BEGIN
  IF p_qty <= 0 OR p_from_godam = p_to_godam THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid godam transfer parameters');
  END IF;

  IF COALESCE(public.get_user_role(), '') NOT IN ('owner', 'manager', 'godam_keeper') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Unauthorized role for godam transfer');
  END IF;

  SELECT qty INTO v_avail
  FROM public.godam_stock
  WHERE product_id = p_product_id AND godam_id = p_from_godam
  FOR UPDATE;

  IF v_avail IS NULL OR v_avail < p_qty THEN
    RETURN jsonb_build_object('ok', false, 'error', format('Insufficient stock in %s', p_from_godam));
  END IF;

  UPDATE public.godam_stock
  SET qty = qty - p_qty, updated_at = now()
  WHERE product_id = p_product_id AND godam_id = p_from_godam;

  INSERT INTO public.godam_stock (product_id, godam_id, qty)
  VALUES (p_product_id, p_to_godam, p_qty)
  ON CONFLICT (product_id, godam_id)
  DO UPDATE SET qty = public.godam_stock.qty + EXCLUDED.qty, updated_at = now();

  RETURN jsonb_build_object('ok', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. Atomic Weighted-Average Stock Intake RPC
CREATE OR REPLACE FUNCTION public.record_intake_atomic(
  p_product_id UUID,
  p_godam TEXT,
  p_qty INTEGER,
  p_unit_cost NUMERIC,
  p_batch_date DATE
)
RETURNS JSONB AS $$
DECLARE
  v_existing_qty INTEGER;
  v_existing_cost NUMERIC;
  v_new_avg NUMERIC;
BEGIN
  IF p_qty <= 0 OR p_unit_cost < 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid quantity or cost');
  END IF;

  IF COALESCE(public.get_user_role(), '') NOT IN ('owner', 'manager', 'godam_keeper') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Unauthorized role for stock intake');
  END IF;

  SELECT COALESCE(SUM(qty), 0) INTO v_existing_qty
  FROM public.godam_stock
  WHERE product_id = p_product_id;

  SELECT avg_cost INTO v_existing_cost
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Product not found');
  END IF;

  v_new_avg := ROUND(((v_existing_qty * v_existing_cost) + (p_qty * p_unit_cost)) / NULLIF(v_existing_qty + p_qty, 0), 2);

  UPDATE public.products SET avg_cost = COALESCE(v_new_avg, p_unit_cost) WHERE id = p_product_id;

  INSERT INTO public.godam_stock (product_id, godam_id, qty)
  VALUES (p_product_id, p_godam, p_qty)
  ON CONFLICT (product_id, godam_id)
  DO UPDATE SET qty = public.godam_stock.qty + EXCLUDED.qty, updated_at = now();

  INSERT INTO public.stock_batches (product_id, godam_id, batch_date, qty, unit_cost)
  VALUES (p_product_id, p_godam, p_batch_date, p_qty, p_unit_cost);

  RETURN jsonb_build_object('ok', true, 'new_avg_cost', v_new_avg);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
