# Product Requirements Document (PRD)
## Maxim Thermal Engineering — Radiator, Tank & Heat-Exchanger Factory ERP

| Field | Value |
| :--- | :--- |
| **Product Name** | Maxim Thermal Engineering — Radiator Factory ERP |
| **Target Platforms** | Cross-Platform Web PWA (Desktop PC Chrome/Edge + Mobile iOS/Android) |
| **Current Baseline** | `v1.0.0` (Frontend & Domain Engine Live on Vercel · Supabase Backend Ready for Full Wiring) |
| **Design Language** | **Invelo Operational Workspace × Maxim Thermal Palette** (`#c62828` Crimson, `#0f2a4d` Navy, `#f3f4f6` Steel Canvas) |
| **Source Artifacts** | 4-Page Handwritten Factory Spec · Maxim Brand System (`design.md`) · DB Migrations (`supabase/migrations/`) |

---

## 1. Executive Summary & Handwritten Spec Interpretation

### 1.1 Exact Business Logic Decoded from the 4-Page Handwritten Document

1. **Multi-Godam (`G1–G5`) Catalog Hierarchy:**
   - **5 Warehouses / Godams:** `G1`, `G2`, `G3`, `G4`, `G5` tracking live per-location piece counts (`e.g. search "4 Row" 26×25 -> G1: 3, G2: 3, G3: 11`).
   - **Product Classification:** Grouped strictly by **Company / Brand** (`King`, `Force`, `Superloads`, `Fauji`, `Commando`, `Maxim`), **Category** (`Radiator`, `Tank`, `Hose Pipe` + industrial extensions `Heat Exchanger`, `Oil Cooler`, `Condenser Coil`), **Size** (`26" 2×25`, `23×23`, `Sizes 1–10`, `550mm`), and **Row Spec** (`2 Row`, `3 Row`, `4 Row`, `5 Row`, `Socket`).
2. **Moving Weighted Average Costing (`maintain avg`):**
   - Exact worked formula verified from Page 1:
     - Batch 1 (`28/11`): `8 pcs @ Rs 50,000 = Rs 400,000`
     - Batch 2 (`29/11`): `10 pcs @ Rs 52,000 = Rs 520,000`
     - **New Moving Average:** `(400,000 + 520,000) / 18 = Rs 51,111.11 (~Rs 51,111)`
   - Subsequent sale (`2 pcs @ Rs 53,000 = Rs 106,000`) locks COGS at the purchase-time weighted average cost snapshot, isolating true gross margin (`e.g. sell Rs 50,000 => profit Rs 9,000`, or `sell Rs 53,000 vs avgCost => profit Rs 3,778` / `Rs 6,000` from batch 1).
3. **Dual-Unit (`Per Pc` vs `Per Kg`) Invoicing & Stocking:**
   - **Radiators & Hose Pipes:** Added and billed **per piece (`pc`)** (e.g., `Commando 550` Hose Pipe: `10 pcs -> Rs 4,000`).
   - **Brass & Aluminum Tanks:** Stocked by piece/weight (`add pcs`, e.g., `50 pcs -> 500 kg`), with **invoice billing calculated `per kg` (`weightKg × ratePerKg`)** while deducting the corresponding `qty` (`pcs`) from the warehouse bin.
4. **Walking Customer vs Named Party Billing + Multi-Godam Fallback:**
   - Operators choose which Godam (`G1–G5`) supplies each invoice line item.
   - If the selected Godam has insufficient quantity (e.g., `G1` has `3` pcs while `5` are ordered), the system alerts the operator and performs **sequential fallback splitting** across `G1–G5` (`G1 (3) + G2 (2)`).
   - **Walking Customer** bills settle immediately (`Cash` or `Bank`, never uncollected Ledger Credit); **Named Parties** post to their **Khata Ledger**.
5. **Automatic Ledgers (`Receivable`, `Cash`, `Advance`, `Payable`) & Daily Receivable Rule:**
   - Exact worked example from Page 3:
     - **Naeem Quetta** billed **Rs 500,000 (`5 lac`)** -> pays installments `120,000` + `80,000` + `50,000` = **Rs 250,000 (`2.5 lac`)** paid -> **Rs 250,000 (`2.5 lac`)** Net Receivable remaining.
     - **Daily Receivable Formula:** `Daily Receivable = Walking Customer Cash Bills (1.0 lac) + Party Ledger Collections (2.5 lac) = 3.5 lac (Rs 350,000)`.
   - Includes **Accounts Payable** tracking for raw material vendors (copper/brass rolling mills, alloys).
6. **Cash Drawer (`cash flows`), Expense Sheet & Opening Balances (`Start Software`):**
   - Live Cash Drawer reconciliation (`Opening Cash + Cash Invoices + Cash Recoveries − Cash Expenses`) kept strictly separate from **Bank Transfers**.
   - **Software Onboarding (`Start Software`):** Must capture **Opening Cash, Opening Bank, Opening Payables, and Existing Customer Opening Khata Balances** so the factory transitions cleanly mid-fiscal cycle without losing prior books.
7. **Evaluation, Forecasting, Customer-Wise Profit & Monthly Executive Summary:**
   - **Evaluation (`Overall kitna maal hai`):** Live total stock valuation (`Σ units/kg × weightedAvgCost`) overall and broken down per Godam (`G1–G5`).
   - **Customer-Wise Profit (`Iss customer se monthly kitna kamaya`):** Net gross profit earned per customer over any selected month/window.
   - **Product Forecasting (`Konsa product kitna bika`):** Visual velocity graphs & hot-product ranking switchable across **Daily / Monthly / Custom Date Range**.
   - **Monthly Summary:** Consolidated statement combining Revenue, Gross Profit, Expenses, Net Profit, Stock Evaluation, Receivables, Payables, and Top Hot Products.
8. **Silent/Non-Intrusive Update Notifications:**
   - Updates propagate via gentle version check notifications (`VersionGate`) rather than abrupt forced reloads mid-invoice.

---

## 2. Strategic Architecture & "Perfection-Grade" Approach

### 2.1 Why a Dual-Layer Offline-First + ACID Database Approach Is Optimal

In Pakistani manufacturing godams (`Korangi Sec-5`, `Faisalabad`, `Lahore`), billing desks experience intermittent Wi-Fi, peak rush billing, and multi-device usage (owner on mobile, billing clerk on PC counter, storekeeper in warehouse). Relying purely on client memory loses data; relying purely on online API calls halts counter billing when fiber drops.

**The Perfect Architecture:**
1. **Pure Deterministic Domain Core (`src/engine/`):** Every financial calculation (Weighted Avg Costing, Multi-Godam Fulfillment Allocation, FIFO Invoice Aging, Receivables Health Score, Daily Receivable, Cash Drawer Formula) runs in zero-dependency pure TypeScript functions verified by unit tests (`Vitest`). **Zero math lives inside React JSX.**
2. **Instant Local-First UI + IndexedDB Vault (`Zustand + idb-keyval + Outbox`):** Every mutation commits optimistically in `<16ms` to IndexedDB (`useErpStore`), writes a rolling backup snapshot (`autoBackup.ts`), optionally writes direct JSON snapshots to a linked PC folder (`showDirectoryPicker`), and enqueues the mutation in `safeSync.ts`.
3. **Authoritative PostgreSQL ACID Backend (`Supabase + PL/pgSQL RPCs + RLS`):** When online (and authenticated via Supabase Auth), queued mutations flush sequentially to Postgres stored procedures (`FOR UPDATE` row-level locks) that prevent negative stock race conditions across concurrent godam clerks and enforce **append-only immutable ledger rows** (`BEFORE UPDATE OR DELETE` trigger blocks tampering).
4. **Invelo Operational Workspace UI (`TopNav Capsule`, `Approvals`, `Calendar`, `Invoice Desk`):** Reduces cognitive clutter by pairing macro KPIs (`Receivables Health`, `Unpaid Aging Bar`) with zero-scroll master-detail workflows, keyboard navigation (`Ctrl+K`), reversible toast `Undo` actions, A4 + 80mm thermal receipts, and WhatsApp dispatch.

---

## 3. Target User Personas & RBAC Permission Matrix

| Role (`user_roles.role`) | Primary Workspace | Allowed Actions | Restricted Actions |
| :--- | :--- | :--- | :--- |
| **`owner` (Director)** | Mobile + Desktop Overview, Approvals, Reporting | Full read/write across `G1–G5`, approve/reject discounts/expenses/write-offs, edit opening balances, manage RBAC users, view net margins & profit | N/A |
| **`manager` (Plant Manager)** | Desktop Overview, Godams `G1–G5`, Approvals | Stock intake, transfers, invoices, ledger payments, expenses, shift closing, submit/approve operational transfers | Cannot delete audit ledgers or reassign Owner role |
| **`billing_clerk` (Counter)** | Invoice Desk, Ledgers, Cash Drawer | Create `pc`/`kg` invoices, collect party khata installments, print A4/80mm receipts, send WhatsApp bills, close shift Z-report | Cannot alter opening balances, approve own discounts, or write off godam stock |
| **`godam_keeper` (Warehouse)** | Godams `G1–G5`, Calendar Inbound, Transfer Modal | View bin matrices (`Used`/`Free`/`Inbound`), receive arriving `INB-*` batches, submit stock transfer or damage write-off approval requests | Cannot view party profit margins or modify financial ledger entries |

---

## 4. Functional Requirements by Module

### FR-1: Overview Command Center (`/`)
- **FR-1.1:** Render real-time Hero **Billed & Collected Spline Chart** switchable across `30 days`, `6 months`, and `12 months` alongside interactive hover breakdowns.
- **FR-1.2:** Compute live **Receivables Health Score (`0–100`)** displaying status band (`Healthy` / `Good` / `Watch` / `Critical`), **Days to clear khata**, **Collection rate (%)**, and **Overdue bills (>14 days)**.
- **FR-1.3:** Provide an interactive **Next Up** priority checklist linking directly to overdue customer ledgers, pending approvals, or arriving `G1–G5` shipments.
- **FR-1.4:** Surface 4 actionable KPI bento tiles (`Cash in Drawer & Bank`, `Receivables Across Parties`, `Inbound Batches ETA`, `Waiting for Owner Approval`), **Top Wholesale Parties** proportional bars, **5-Godam (`G1–G5`) unit/value snapshot cards**, and a **9-Week Dispatch Activity Dot Matrix**.

### FR-2: Owner Approvals Engine (`/approvals`)
- **FR-2.1:** Queue operational exceptions across 4 categories: `Discount` (`DSC-*`), `Expense` (`EXP-*`), `Write-off` (`WRF-*`), and `Transfer` (`TRF-*`).
- **FR-2.2:** Support `Waiting on you` and `Decided` tabs with live count badges, combined PKR exposure metric, and type filter chips.
- **FR-2.3:** Clicking **Approve** atomically applies side effects (`Expense -> Cash/Expense Sheet`, `Transfer -> Move G1..G5 stock`, `Write-off -> Deduct damaged qty`, `Discount -> Post Ledger credit note`) and fires a toast with a reversible **Undo** action (`undoApprovalDecision`).
- **FR-2.4:** Provide `+ Submit Request` form validated via Zod (`CreateApprovalSchema`) for clerks and godam keepers.

### FR-3: Plant & Financial Calendar (`/calendar`)
- **FR-3.1:** Render interactive `Month` calendar grid (`Mon–Sun`) and `Agenda` list view with colored category dots (`Invoices due`, `Inbound batches`, `Collections`, `Tax & Stock-take`).
- **FR-3.2:** Automatically project `InboundOrder` ETAs (`INB-201..203`) alongside manual `ScheduleEvent` entries.
- **FR-3.3:** Clicking any day populates the **Day Inspector Panel** with contextual actions: **Receive into Godam**, **Remind (WhatsApp pre-fill + counter increment)**, **Open in Invoice Desk**, or **Mark done**.

### FR-4: Invoice Desk & Dual-Unit Multi-Godam Builder (`/invoices`)
- **FR-4.1:** Top **Total Unpaid** bento card showing 4-segment proportional bar (`Settled`, `Current`, `8–15d Aging`, `16d+ Overdue`), overdue PKR total, open current bills, and average days to settle.
- **FR-4.2:** Master-Detail **Invoice Desk**: searchable/filterable left queue (`All`, `Overdue`, `Partial`, `Paid`) synchronized with a right-hand detail sheet displaying the **5-step Lifecycle Stepper** (`Created -> Dispatched -> Delivered -> Due -> Paid`), line items, and inline **Record Payment** drawer.
- **FR-4.3:** **New Invoice Builder**:
  - Toggle `Walking Customer` (Cash/Bank only) vs `Named Party` (Cash/Bank/Credit + Advance).
  - Support `Per Pc` and `Per Kg` (`weightKg × sellRate`) per line item.
  - Display live **Multi-Godam Fallback Alert** and split shortages automatically across `G1–G5` if primary bay lacks quantity.
  - Snapshot exact `avgCost` per invoice line so later purchase price changes never rewrite historical profit.
- **FR-4.4:** **Maxim-Branded Print & Export Engine (`ReceiptModal.tsx`):**
  - Paginated **A4 Invoice** & **80mm Thermal Slip** toggle.
  - Maxim cutout logo + centered watermark, Code-128 style vector barcode, `QRCodeSVG` verification code, `number-to-words` **Amount in Words (PKR)**, Previous/Net Khata balance summary, dual signature lines, `Download PDF`, `Print`, `SQL/JSON Backup`, and 1-click **WhatsApp** bill text.

### FR-5: Multi-Godam Inventory (`G1–G5`), Weighted Avg Costing & Intake (`/stock`)
- **FR-5.1:** Search & multi-filter catalog by **Brand** (`King`, `Force`, `Superloads`, `Fauji`, `Commando`, `Maxim`), **Category**, **Core Size / Row Spec**, and **Godam (`G1–G5`)**, showing 5-square per-SKU availability heatstrips and stock valuation (`Overall kitna maal hai`).
- **FR-5.2:** **Godams (`G1–G5`) Bin Matrix View:** Visual bay utilization grids (`Used`, `Free`, `Inbound` 3-state dots) with category filter tabs, top SKUs per warehouse, and 1-click **Receive Inbound Batch** action.
- **FR-5.3:** **Stock Intake & New SKU:** Recalculates `avgCost` atomically via Moving Weighted Average formula with live before/after preview before saving.
- **FR-5.4:** **Inter-Godam Transfer (`AppModals`):** Atomic stock movement between any two distinct godams (`G1–G5`) guarded by Zod validation.

### FR-6: Auto-Ledgers, Customer Khata & Supplier Payables (`/ledgers`)
- **FR-6.1:** Real-time Party Khata cards and statement ledger updating automatically on every invoice, cash recovery, bank installment, or customer advance.
- **FR-6.2:** Track **Accounts Payable** for factory vendors (`Pak Copper & Brass Rolling Mills`, `Sargodha Industrial Alloys`) and record supplier settlements.
- **FR-6.3:** Enforce 10-dot settlement cadence strips and WhatsApp Khata balance reminders.

### FR-7: Cash Drawer, Expenses & Shift Z-Report (`/cash`)
- **FR-7.1:** Live separation of **Cash Drawer** (`Cash Bills + Cash Recoveries − Cash Expenses + Opening Cash`) and **Bank Account**.
- **FR-7.2:** Categorized Factory Expense logging (`Factory Labor`, `Electricity & Fuel`, `Freight & Cartage`, `Materials & Consumables`, `Rent & Overhead`).
- **FR-7.3:** End-of-day **Shift Z-Report Closing**: logs expected cash vs physical counted cash, computes exact over/short variance, and persists shift sign-offs.

### FR-8: Analytics, Customer Profit, Forecasting & Exports (`/reporting`)
- **FR-8.1:** **Customer-Wise Profit Ranking** filtered by month (`iss customer se monthly kitna kamaya`).
- **FR-8.2:** **Product Velocity & Hot Product Forecasting** filterable across Daily, Monthly, and Custom Start/End dates.
- **FR-8.3:** Monthly Executive Financial Summary + lazy-loaded multi-sheet **Excel Workbook (`.xlsx`)** and **CSV** exports.

### FR-9: Opening Setup, Backup Vault & Version Gate (`/setup`)
- **FR-9.1:** Edit Opening Cash, Bank, Payable & Start Date balances and create new Party accounts with opening receivable (`Start Software`).
- **FR-9.2:** Role switcher (`owner`, `manager`, `billing_clerk`, `godam_keeper`), manual cloud outbox sync status, and Rolling Backup Vault (`recordRollingSnapshot`, PC Folder auto-save via `showDirectoryPicker`, and full `.json` vault export).
- **FR-9.3:** Non-intrusive update banner checking `/version.json` against client version (`VersionGate.tsx`).

---

## 5. Non-Functional Requirements, Security & Production Gaps to Complete Next

### 5.1 Security & Data Integrity Controls
- **HTTP Hardening (`vercel.json`):** Strict Content-Security-Policy (`frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`), HSTS preload (`max-age=63072000`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.
- **Database Integrity (`supabase/migrations/`):** PostgreSQL Row-Level Security (RLS) on every table, `FOR UPDATE` transactional locks on godam stock deductions, and immutable `ledger_entries` append-only trigger (`NO UPDATE / DELETE`).
- **Client Validation:** All state mutations pass `Zod` schemas before entering state or IndexedDB.

### 5.2 Remaining Backend Wiring Phase (Path to Full Multi-Device Production Perfection)
While the full UI/UX, domain math engines, PWA offline storage, receipts, tests, and local backup vault are **live today (`v1.0.0`)**, turning this into a multi-user cloud-synchronized production platform requires one clean backend wiring phase (**Migration `003` + Supabase Auth**):
1. **Supabase Auth Screen & Session Bootstrap:** Replace the Setup-screen local role selector with real Supabase email/OTP login + `user_roles` session hydration in production.
2. **Migration `003_sync_invelo_modules.sql`:**
   - Expand `products.category` CHECK constraint in Postgres from `('Radiator', 'Tank', 'Hose Pipe')` to include `'Heat Exchanger'`, `'Oil Cooler'`, `'Condenser Coil'`.
   - Create `approvals` and `schedule_events` tables with RLS policies (`owner`/`manager` approval authority vs `clerk`/`keeper` request insertion).
   - Map `safeSync.ts` mutation types (`INVOICE`, `PAYMENT`, `EXPENSE`, `STOCK_INTAKE`, `TRANSFER_GODAM`, `APPROVAL_DECISION`) to real `supabase.rpc(...)` calls instead of queued demo acks when `VITE_SUPABASE_URL` is configured.
3. **Full Vault Restore UI & Shift Conflict Resolution:** Add idempotent client UUIDs (`client_tx_id UNIQUE`) in `invoices` and `ledger_entries` so offline reconnect never duplicates a synced bill, plus a `Restore Vault (.json)` importer in Setup.

---

## 6. Acceptance Criteria & Quality Gates

1. `npm run verify` exits `0` cleanly (`eslint .` with zero warnings, `vitest run` 100% pass across costing/inventory/ledger/aging/health/approvals, `tsc --noEmit`, `vite build` PWA generation).
2. Zero placeholder strings (`lorem ipsum`) and zero forbidden unrelated branding in app bundles.
3. Zero console errors and zero page-level horizontal overflow (`scrollWidth <= viewportWidth`) on both Desktop (`1440×900`) and Mobile (`390×844`) across Light & Dark themes.
4. Synchronized semantic versioning across `package.json`, `public/version.json`, and `CHANGELOG.md` via `npm run bump`, enforced in GitHub Actions (`ci-security.yml`).
