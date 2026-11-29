-- Radiator Factory ERP — Hardened PostgreSQL Schema & Row-Level Security (RLS)
-- Multi-Godam (G1-G5) Inventory, Weighted Avg Costing, Dual-Unit Invoicing & Auto-Ledgers

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Products & Weighted Average Cost
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT UNIQUE NOT NULL,
  brand TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Radiator', 'Tank', 'Hose Pipe')),
  size TEXT NOT NULL,
  row_spec TEXT,
  unit_mode TEXT NOT NULL CHECK (unit_mode IN ('pc', 'kg')),
  avg_cost NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (avg_cost >= 0),
  sell_price NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (sell_price >= 0),
  kg_per_pc NUMERIC(10, 3) NOT NULL DEFAULT 1 CHECK (kg_per_pc > 0),
  reorder_point INTEGER NOT NULL DEFAULT 5 CHECK (reorder_point >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Per-Godam Stock (G1..G5)
CREATE TABLE IF NOT EXISTS public.godam_stock (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  godam_id TEXT NOT NULL CHECK (godam_id IN ('G1', 'G2', 'G3', 'G4', 'G5')),
  qty INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, godam_id)
);

-- 3. Stock Purchase Batches
CREATE TABLE IF NOT EXISTS public.stock_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  godam_id TEXT NOT NULL CHECK (godam_id IN ('G1', 'G2', 'G3', 'G4', 'G5')),
  batch_date DATE NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_cost NUMERIC(14, 2) NOT NULL CHECK (unit_cost >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Customers (Named Parties + Walking Counter)
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Local',
  is_walking BOOLEAN NOT NULL DEFAULT false,
  opening_receivable NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (opening_receivable >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Invoices & Line Items
CREATE TABLE IF NOT EXISTS public.invoices (
  id TEXT PRIMARY KEY,
  invoice_date DATE NOT NULL,
  customer_id UUID NOT NULL REFERENCES public.customers(id),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Bank', 'Credit')),
  paid_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  subtotal NUMERIC(14, 2) NOT NULL CHECK (subtotal >= 0),
  total_profit NUMERIC(14, 2) NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoice_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id TEXT NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  godam_id TEXT NOT NULL CHECK (godam_id IN ('G1', 'G2', 'G3', 'G4', 'G5')),
  unit_mode TEXT NOT NULL CHECK (unit_mode IN ('pc', 'kg')),
  qty INTEGER NOT NULL CHECK (qty > 0),
  weight_kg NUMERIC(12, 3) NOT NULL DEFAULT 0 CHECK (weight_kg >= 0),
  sell_rate NUMERIC(14, 2) NOT NULL CHECK (sell_rate > 0),
  avg_cost_snapshot NUMERIC(14, 2) NOT NULL CHECK (avg_cost_snapshot >= 0),
  line_total NUMERIC(14, 2) NOT NULL,
  line_profit NUMERIC(14, 2) NOT NULL
);

-- 6. Auto-Ledger & Expenses
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_date DATE NOT NULL,
  party_id UUID NOT NULL REFERENCES public.customers(id),
  entry_type TEXT NOT NULL CHECK (entry_type IN ('Opening', 'Bill', 'Payment', 'Advance', 'Payable')),
  method TEXT NOT NULL CHECK (method IN ('Cash', 'Bank', 'Ledger')),
  debit NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_date DATE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL CHECK (method IN ('Cash', 'Bank')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast query paths
CREATE INDEX IF NOT EXISTS idx_ledger_party_date ON public.ledger_entries(party_id, entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_date ON public.invoices(invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoice_lines_product ON public.invoice_lines(product_id);

-- Strict Row-Level Security (Zero unauthenticated public writes/reads)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.godam_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated read products" ON public.products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read godam_stock" ON public.godam_stock FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read customers" ON public.customers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read invoices" ON public.invoices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read invoice_lines" ON public.invoice_lines FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read ledger_entries" ON public.ledger_entries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read expenses" ON public.expenses FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated insert expenses" ON public.expenses FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
