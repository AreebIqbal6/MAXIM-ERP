BEGIN;
SELECT plan(3);

-- Verify Row-Level Security is enabled on sensitive financial & inventory tables
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE relname = 'products'), 'RLS enabled on products');
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE relname = 'invoices'), 'RLS enabled on invoices');
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE relname = 'ledger_entries'), 'RLS enabled on ledger_entries');

SELECT * FROM finish();
ROLLBACK;
