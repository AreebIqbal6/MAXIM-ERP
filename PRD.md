# Product Requirements Document (PRD)
## Maxim Thermal Engineering — Radiator, Tank & Heat-Exchanger Factory ERP

| Field | Value |
| :--- | :--- |
| **Product Name** | Maxim Thermal Engineering — Radiator Factory ERP |
| **Live Production URL** | [https://maximerp.vercel.app/](https://maximerp.vercel.app/) |
| **Repository** | `https://github.com/AreebIqbal6/RADIATOR-FACTORY-ERP` |
| **Current Baseline** | `v1.0.0` (Full Invelo × Maxim PWA, Pure Engines, Receipt Engine, Auto-Backup Vault, Zero-Mouse Counter Controls Live) |
| **Design Palette** | Maxim Thermal Engineering (`#c62828` Crimson, `#0f2a4d` Navy, `#f3f4f6` Steel Canvas, Dark Workshop Mode `#101216`) |
| **Source Artifacts** | 4-Page Handwritten Factory Spec · `design.md` · `supabase/migrations/001_schema.sql` & `002_rpc_and_rbac.sql` |

---

## 1. Complete Understanding of the 4-Page Handwritten Notes

Every module and calculation in this ERP comes directly from the 4-page handwritten factory specification (`WhatsApp PDF`):

### Page 1 — Core Inventory Classification, Invoicing & Weighted Average Costing
- **Products & Core Sizes:** Margin sketch notes `2×25`, `23×23`, `23×23 13` (radiator core dimensions). Inventory lists major companies/brands: **King** (`sizes 1–10` with `IN price`), **Force**, and **Superloads**.
- **Invoice Calculation Example:** `e.g. 26" 2×25 (2) × 50,000 = 100,000/-` yielding **`profit: 9,000/-`** based on purchase cost basis.
- **Worked Moving Weighted Average Formula (`avg`):**
  - Batch 1 (`28/11`): `8 pcs @ Rs 50,000 = Rs 400,000` (initial stock sold `2 pcs @ Rs 53,000 = Rs 106,000` -> profit `Rs 6,000/-` at `50k` basis).
  - Batch 2 (`29/11`): `10 pcs @ Rs 52,000 = Rs 520,000`.
  - Combined formula: `(400,000 + 520,000) / 18 = Rs 51,111` new weighted average cost -> selling `2 pcs @ Rs 53,000 = Rs 106,000` automatically computes margin against `Rs 51,111`.

### Page 2 — Multi-Godam (`G1–G5`), Sequential Fallback, Walking Sales & Financial Flows
- **Multi-Godam (`G1, G2, G3, G4, G5`) Structure:** Stock must be filterable and tracked per Godam (`G1..G5`), organized by **Company names**, **Categories**, and **Sizes**.
- **`Input prices and maintain avg`:** Entering a new stock batch requires cost input and automatically updates the weighted average cost across all stock.
- **System Updates (`Not Imp` note):** *"Changes from System Update via notification"* — app releases notify operators gently via a toast/banner instead of forcing disruptive reloads mid-transaction.
- **Invoice Godam Selection & Fallback Rule:**
  - *"also for walking customer."* (instant cash counter billing alongside party ledger sales).
  - *"Option about which Godam is used in our opr. if there isn't enough products, we have option to select another Godam then."* (if `G1` lacks stock for a full order, operators pick or auto-split shortage from `G2..G5`).
- **Auto-Ledger & Cash Flow Loops:**
  - `Ledger (auto) -> Receivable, Cash, advance`
  - `Cash flows (drawer)` tracking `bill`, `bank`, `Walking Customer`, `Payment update`, connected to an **`Expense Sheet`**.

### Page 3 — Brands/Row Specs, Khata Ledger Math, Daily Receivable & Onboarding
- **Brands & Rows Tree:**
  - **King:** `2 ROW`, `3 ROW`, `4 ROW`, `5 ROW`, plus `Socket` and `Commando 550`.
  - **Fauji:** `4 ROW`, `5 ROW`.
- **Instant Multi-Godam Stock Search:** Example `search: 4 Row` (`26×25`) shows live quantity split (`G1: 3`, `3`, `11`).
- **Worked Party Khata + Daily Receivable Math:**
  - Customer **Naeem Quetta** billed **`5 lac` (`Rs 500,000`)**.
  - Installment Ledger Recoveries: `1) 120,000` + `2) 80,000` + `3) 50,000` = **`2.5 lac` (`Rs 250,000`)** collected; **`2.5 lac`** balance due.
  - **Daily Receivable Formula (`D. Rec`):** `Ledger Recoveries (2.5 lac) + Walking Customer Counter Sales (1.0 lac) = 3.5 lac (Rs 350,000)`.
- **Bottom Requirements Checklist:**
  - `Account Receivable & Payable` (both customer debtors and supplier/mill creditors)
  - `Start Software: Current Balance & baad entry start` (capture Opening Cash, Bank, Payable & Party Receivables before day-1 billing)
  - `Profit Analysis`
  - `Per kg ya per Quantity` (dual-unit billing)

### Page 4 — Forecasting, Dual-Unit Tanks vs Hose Pipes, Evaluation, Customer Profit & Search
- **`Product Forecasting`:** *"Graphical Visual -> konsa product kitna bika and per day / monthly / custom."*
- **`Tanks & HP` (Dual-Unit Mechanics):**
  - **Tanks (`kg` billing):** *"add pcs"* (`50 pcs -> 500 kg` example) for stock bins, then invoice **`pcs + per kg (price -> per kg)`** so inventory deducts pieces while billing charges exact weight (`weightKg × sellRate`).
  - **Hose Pipe (`pc` billing):** e.g., `Commando 550 pc · sell -> 10 pc -> 4,000/-`.
- **`Evaluation`:** *"Overall kitna maal hai -> amount"* (aggregate PKR stock value across all batches & godams).
- **`Profit analysis - Customer Wise`:** *"iss customer se monthly kitna kamaya"* (exact gross profit earned per customer per month).
- **`Monthly Summary`:** Consolidated dashboard/report of *Profits, Expense, Evaluation, Receivable & Payables, Forecasting (Hot products)*.
- **`Search: filter by`:** Simultaneous filtering by `Brand Name`, `Size`, and `Categories`.

---

## 2. How We Plan to Solve the Problem Professionally

### 2.1 Four-Pillar Engineering Strategy
1. **Pure Deterministic Financial Kernel (`src/engine/`):**
   - Zero accounting math lives inside React JSX. Weighted average costing (`costing.ts`), multi-godam fulfillment planning (`inventory.ts`), khata balances + daily receivables + cash drawer equations (`ledger.ts`), and customer profitability / FIFO invoice aging / receivables health scoring (`analytics.ts`) live in pure TypeScript modules tested automatically via `Vitest`.
2. **Offline-First Resilience (`IndexedDB + Outbox + Auto-Backup Vault`):**
   - Counter billing in Korangi, Faisalabad, or Lahore godams cannot stall if internet drops. Every invoice, batch intake, transfer, expense, and approval commits instantaneously to **IndexedDB (`idb-keyval` + Zustand)**, saves a rolling recovery snapshot (`autoBackup.ts`), optionally writes individual `.json` + `.sql` files to a linked Windows/Mac folder via File System Access (`showDirectoryPicker`), and queues cloud mutations in `safeSync.ts` to auto-flush on reconnect.
3. **Zero-Mouse / Minimal-Click Counter Terminal UX:**
   - Busy billing counters run 5× faster with keyboards than mice. Global shortcuts (`Ctrl+K` / `/`, `Alt+1..9`, `Alt+N`, `Alt+T`, `?`), `Invoice Desk` keys (`J/K`, `R`, `P`, `N`), `New Invoice Builder` flows (`1-Click Party Presets`, `F2` Add Line, `Ctrl+Enter` Post & Print), `Receipt Modal` keys (`T` 80mm toggle, `P` print, `D` PDF, `Esc`), `Approvals` card hotkeys (`J/K`, `A`, `X`), and `Ledger` `Quick Fill` chips eliminate repetitive clicks.
4. **Authoritative Multi-Device Backend Roadmap (`Supabase PostgreSQL ACID RPCs + RLS`):**
   - Database tables & strict RLS policies exist in [001_schema.sql](file:///C:/Users/ESHOP/.gemini/antigravity/scratch/RADIATOR-FACTORY-ERP/supabase/migrations/001_schema.sql) and [002_rpc_and_rbac.sql](file:///C:/Users/ESHOP/.gemini/antigravity/scratch/RADIATOR-FACTORY-ERP/supabase/migrations/002_rpc_and_rbac.sql) (including `FOR UPDATE` stock locks and append-only `ledger_entries` triggers).
   - **Next Production Backend Milestone (`Migration 003 + Auth`):**
     - Expand Postgres `products.category` CHECK constraint to match all 6 Zod categories (`Heat Exchanger`, `Oil Cooler`, `Condenser Coil`).
     - Add Postgres tables & RLS for `approvals` and `schedule_events`.
     - Wire real Supabase Auth sign-in (`user_roles` DB lookup) and map `safeSync.ts` directly to idempotent `supabase.rpc(...)` calls when `VITE_SUPABASE_URL` is provided.

---

## 3. Operator Personas & RBAC Matrix

| Role (`user_roles.role`) | Scope | Permissions |
| :--- | :--- | :--- |
| **`owner`** | All Plants (`G1–G5`) | Full access to Overview, Approvals sign-off, Profit/Evaluation reports, Opening Setup, Excel exports, and User Role management |
| **`manager`** | Plant & Warehouses | Stock intake, G1–G5 transfers, invoicing, khata payments, expenses, shift closing, and approval submission |
| **`billing_clerk`** | Counter Desk | Invoice Desk & Builder (`pc`/`kg`), A4/80mm receipts, WhatsApp dispatch, customer collections, Shift Z-Report (Excel workbook & Profit margins restricted by role) |
| **`godam_keeper`** | Warehouse Floor | Bay Bin Matrices (`G1–G5`), inbound batch receipt, stock transfers, and damage write-off requests |

---

## 4. Complete Module, Tab & Button-by-Button Functional Specification

Every single route, modal, tab, and clickable button implemented in the software is documented below:

### 4.1 Global Navigation Shell, Docks & Modals

#### Top Header Capsule (`TopNav.tsx`)
| Control / Button | Location | Exact Action Performed |
| :--- | :--- | :--- |
| **Maxim Logo (`MT` Brand Cutout)** | Top-left header | Navigates cleanly to `/` (`Overview` Dashboard). Automatically switches between light cutout (`/brand/maxim-logo-cutout.png`) and dark header lockup (`/brand/maxim-logo-dark.png`). |
| **Capsule Icon Pills (`Overview`, `Approvals`, `Calendar`, `Invoices`, `Godams`, `Ledgers`, `Cash`, `Reports`)** | Center dark navy capsule | Switches active module (`/`..`/reporting`) with GSAP `slidePill` crimson highlight animation and live notification count badges (`Approvals` pending count, `Godams` low-stock SKUs, `Ledgers` open receivables). |
| **`New Invoice` CTA Button** | Top-right capsule bar | Immediately opens `/invoices` straight on the **`New Invoice Builder`** tab with customer input focused (`Alt+N`). |
| **`Search` MagnifyingGlass Button (`xl:hidden`)** | Top-right utility cluster | Opens the Global Command Palette modal (`Ctrl+K` or `/`). |
| **`Toggle theme` Sun/Moon Button (`xl:hidden`)** | Top-right utility cluster | Toggles Light mode (`#f3f4f6`) ↔ Workshop Dark mode (`#101216`) and persists to `localStorage`. |
| **`Notifications` Bell Button** | Top-right utility cluster | Opens dropdown popover showing clickable deep links to pending approvals (`/approvals`), low-reorder SKUs (`/stock`), and open party receivables (`/ledgers`), plus **`Close`** button. |
| **`MT` Setup Avatar Button** | Top-right corner | Navigates directly to `/setup` (**Opening Setup, RBAC & Backup Vault**). Turns Crimson when active. |

#### Left Floating Dock (`FloatingDock.tsx` — Desktop `xl+`) & Mobile Bar (`MobileBottomNav.tsx`)
| Control / Button | Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`Search (Ctrl+K or /)`** | Floating Dock (`xl+`) | Opens Command Search modal. |
| **`New Invoice (Alt+N)`** | Floating Dock (`xl+`) | Opens `/invoices` → **`New Invoice Builder`**. |
| **`Transfer Stock (Alt+T)`** | Floating Dock (`xl+`) | Opens the **Transfer Stock Between Godams (`G1–G5`)** modal. |
| **`Dark Mode` / `Light Mode`** | Floating Dock (`xl+`) | Toggles Dark/Light theme. |
| **`5 Godams (Alt+5)`** | Floating Dock (`xl+`) | Navigates directly to `/stock` with **`Godams (G1–G5)` Bin Matrix** active. |
| **`Keyboard Shortcuts (?)`** | Floating Dock (`xl+`) | Opens the full **Keyboard-First Counter Controls** overlay. |
| **Mobile Sticky Dock (`Overview`, `Approvals`, `+ Invoice`, `Calendar`, `Godams`) + Top Horizontal Strip** | Bottom & Top on `< lg` screens | Provides thumb-zone navigation (`44px+` touch targets) + horizontal pill strip covering all 9 routes without page overflow. |

#### Global Modals (`AppModals.tsx` & `VersionGate.tsx`)
| Control / Button | Where | Exact Action Performed |
| :--- | :--- | :--- |
| **Command Search Items + Close (`×`)** | `modal === 'search'` | Keyboard (`↑`/`↓` + `Enter`) or click jumps straight to any matching SKU (`/stock`), Customer Ledger (`/ledgers` pre-filtered), Invoice (`/invoices` pre-selected), or Quick Action. |
| **`Confirm Transfer` / `Cancel [Esc]`** | `modal === 'transfer'` | Validates source ≠ destination Godam and sufficient stock, deducts `fromGodam`, credits `toGodam`, queues sync, and closes modal. |
| **Shortcut Guide Close (`×` / `Esc`)** | `modal === 'shortcuts'` | Closes hotkey cheat-sheet modal. |
| **`Maxim ERP vX.X.X Ready — Tap to Update`** | `VersionGate.tsx` bottom pill | Appears automatically if `/version.json` publishes a newer release; updates Service Worker registrations and performs cache-busting reload cleanly. |

---

### 4.2 Module 1 — Overview Command Center (`/` · `DashboardView.tsx`)
| Control / Button | Section | Exact Action Performed |
| :--- | :--- | :--- |
| **`Transfer Godam`** | Header CTA | Opens **Transfer Stock Between Godams** modal. |
| **`Create an invoice`** | Header Primary CTA | Opens **`New Invoice Builder`** directly. |
| **`30 days` \| `6 months` \| `12 months`** | Hero Spline Card | Switches chart dataset (`Weekly` vs `6-Month` vs `12-Month Rolling`) in `RevenueCostSpline` with interactive hover tooltip. |
| **Godam Snapshot Cards (`G1`, `G2`, `G3`, `G4`, `G5`)** | Base of Hero Card | Shows live pieces & valuation per warehouse; clicking any card navigates directly to **`Godams (G1–G5)`** view. |
| **`Aging >`** | `Receivables health` Card | Deep-links straight to `/invoices` on the **`Aging (AR)`** tab. |
| **`Next up` Task Checkboxes & Arrow (`→`) Buttons** | `Next up` Checklist | Clicking task text toggles strike-through completion; clicking the circular arrow (`→`) navigates straight to the relevant action view (`Ledgers`, `Approvals`, `Calendar`/`Stock`). |
| **`Drawer`** | Bento Tile #1 | Navigates to `/cash` (**Cash Drawer & Shift Z-Report**). |
| **`Open board`** | Bento Tile #2 | Navigates to `/ledgers` (**Auto-Ledgers**). |
| **`Schedule`** | Bento Tile #3 | Navigates to `/calendar` (**Plant Calendar**). |
| **`Review`** | Bento Tile #4 | Navigates to `/approvals` (**Approvals Queue**). |
| **`All parties >` & Each Party Bar Row** | `Top wholesale parties` | Clicking a party row opens `/ledgers` **pre-filtered to that customer** and selects them for collection; **`All parties >`** opens all ledgers. |
| **`Forecast >`** | `Cash flow & 9-week cadence` | Navigates to `/reporting` (**Reporting & Forecasting**). |
| **`Collect`** | `Coming in` rows | Opens `/ledgers` **pre-selected to that party** so cash/bank recovery can be posted immediately. |
| **Clickable Dispatch Invoice Rows** | `Plant activity` | Clicking any row opens `/invoices` on **`Invoice desk`** with **that exact invoice selected**. |

---

### 4.3 Module 2 — Owner Approvals Queue (`/approvals` · `ApprovalsView.tsx`)
| Control / Button | Section | Exact Action Performed |
| :--- | :--- | :--- |
| **`Waiting on you` \| `Decided`** | Header Segment Tabs | Switches between pending requests and already-decided audit history. |
| **`Submit Request`** | Header Primary CTA | Opens the **New Approval Request** modal. |
| **`All` \| `Discount` \| `Expense` \| `Write-off` \| `Transfer`** | Filter Pills | Filters visible cards by request category with live item counts. |
| **`Reject [X]`** | Pending Approval Card | Marks item `'rejected'`, logs timestamp, triggers rolling snapshot backup, and pops Sonner toast with reversible **`Undo`**. |
| **`Approve [A]`** | Pending Approval Card | Atomically executes real business impact (`Expense -> posts Expense voucher`, `Transfer -> moves G1–G5 stock`, `Write-off -> deducts damaged pcs`, `Discount -> posts Ledger credit note`), updates card to `Approved`, and pops Sonner **`Undo`** toast. |
| **`Reopen`** | Decided Card | Calls `undoApprovalDecision(id)` cleanly reversing expense/stock/ledger side effects and returning card to pending queue. |
| **`Queue for Approval` / `Cancel` / `×`** | `New Approval Request` Modal | Validates inputs via `CreateApprovalSchema` (`Zod`) and prepends a new coded request (`DSC-*`, `EXP-*`, `WRF-*`, `TRF-*`) to the pending queue. |

---

### 4.4 Module 3 — Plant & Financial Calendar (`/calendar` · `CalendarView.tsx`)
| Control / Button | Section | Exact Action Performed |
| :--- | :--- | :--- |
| **`Month` \| `Agenda`** | Header View Switcher | Toggles between interactive 7-column calendar grid and chronological Agenda list (`V` hotkey). |
| **`Schedule Event` / Day `+` Icon Button** | Header / Day Inspector | Opens **Schedule Factory Event** modal (auto-filled with clicked day's date when opened via Day `+`). |
| **`All` \| `Invoices due` \| `Inbound batches` \| `Collections` \| `Tax & Stock-take`** | Colored Category Dots Bar | Filters calendar cells & Agenda rows by operational category. |
| **`Today` / `<` (Prev Month) / `>` (Next Month)** | Calendar Controls | Jumps back to active plant date (`2026-12-01`) or steps months cleanly. |
| **Clickable Day Cells** | Calendar Grid | Selects any date (`selectedIso`) and populates the Right-Hand Day Inspector panel. |
| **`Receive into G1–G5`** | Day Inspector (`inbound_batch`) | Atomically receives an in-transit shipment into target Godam stock (`receiveInboundOrder`), recalculating Weighted Avg Cost! |
| **`Remind (N)` → `Open WhatsApp`** | Day Inspector & Agenda | Increments `reminderCount`, fires Sonner toast with **`Open WhatsApp`** pre-filled party payment message. |
| **`Open Desk`** | Day Inspector (`invoice_due`) | Jumps straight to `/invoices` (**Invoice Desk**). |
| **`Mark done` / `Done`** | Day Inspector | Toggles event completion status (`open` ↔ `done`). |
| **`Save Event` / `Cancel` / `×`** | `Schedule Factory Event` Modal | Validates via `CreateScheduleEventSchema` and saves event directly into IndexedDB store + selects that date. |

---

### 4.5 Module 4 — Invoices Desk, New Invoice Builder & Receipt Modal (`/invoices` · `InvoiceView.tsx` & `ReceiptModal.tsx`)

#### Invoice Workspace Controls (`InvoiceView.tsx`)
| Control / Button | Tab / Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`Export`** | Header | Dynamically imports `ExcelJS` (`exportErpWorkbookExcel`) and downloads formatted 4-sheet `.xlsx` workbook. |
| **`New invoice`** | Header Primary CTA | Switches immediately to **`New Invoice Builder`** tab. |
| **`Invoice desk` \| `New Invoice Builder` \| `Aging (AR)` \| `Reminders`** | `SlidingTabs` | Switches between master-detail desk, multi-godam billing form, aging ledger, and WhatsApp reminder queue. |
| **`all` \| `overdue` \| `partial` \| `paid` + Search `/` + Invoice Queue Cards** | Desk Left Queue | Filters and selects bills (`J`/`ArrowDown`, `K`/`ArrowUp`) synchronizing the right Detail Sheet. |
| **`WhatsApp`** | Desk Right Detail Sheet | Opens `api.whatsapp.com/send` with itemized Maxim invoice text & party phone number. |
| **`Receipt / PDF [R]`** | Desk Right Detail Sheet | Opens the paginated **`ReceiptModal`** (`INV-XXXX`) with Barcode, Maxim Cutout Logo, QR Code, Amount in Words & Khata balance. |
| **`Record payment [P]` → `Post Installment` / `Cancel`** | Desk Right Detail Sheet | Opens inline settlement form pre-filled with due balance; submitting posts Cash/Bank ledger credit directly to `ledgerEntries` & Cash Drawer. |
| **`1-Click Preset` (`Walking (Cash)`, `Naeem Quetta (Khata)`, etc.)** | Builder Top Bar | Sets customer account and appropriate payment mode (`Cash` or `Credit`) in **one click**. |
| **`Add Line [F2]`** | Builder Header | Appends a new radiator/tank/hose-pipe draft line defaulting to available catalog SKU & Godam. |
| **`Trash` (`Remove line`)** | Draft Line Row | Removes line item (available whenever `lines.length > 1`). |
| **`Post Invoice [Ctrl+Enter]`** | Builder Footer | Validates quantities against `G1–G5` (splitting shortages via Multi-Godam fallback if needed), snapshots `avgCost`, creates invoice + ledger entries + auto-backup snapshot, and immediately opens **`ReceiptModal`**. |
| **`Follow up`** / **`Send Khata Reminder`** | `Aging (AR)` / `Reminders` Tabs | Launches pre-filled WhatsApp khata collection notice for overdue party balances. |

#### Printable & Export Receipt Engine (`ReceiptModal.tsx`)
| Control / Button | Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`A4 Invoice` \| `80mm Thermal [T]`** | Modal Top-Left Toggle | Switches seamlessly between paginated A4 Corporate Tax/Challan layout (22 items p.1, 34 p.2+, barcode, QR, watermark, dual signatures) and 80mm thermal slip (`302px` monospace). |
| **`WhatsApp`** | Modal Toolbar | Launches WhatsApp with itemized bill + previous balance + net khata balance due. |
| **`PDF [D]`** | Modal Toolbar | Dynamically imports `html-to-image` + `jsPDF` (`exportReceiptElementToPdf`) and downloads `Maxim-Thermal-INV-XXXX.pdf`. |
| **`SQL Backup`** | Modal Toolbar | Saves `INSERT INTO public.invoices` SQL + JSON recovery bundle into linked PC Backup folder (`MAXIM_ERP_BACKUP/ORDERS/...`) or downloads `.sql`. |
| **`Print [P]`** | Modal Toolbar | Triggers clean `@media print` browser print (strips all UI chrome, leaving crisp white paper A4/thermal output). |
| **Close (`×` / `Esc`)** | Modal Top-Right | Closes receipt modal cleanly. |

---

### 4.6 Module 5 — Stock Valuation, Search & 5 Godams (`G1–G5`) (`/stock` · `InventoryView.tsx` & `GodamsView.tsx`)
| Control / Button | Tab / Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`Stock & Valuation` \| `Godams (G1–G5)` \| `Purchase Intake` \| `+ New SKU`** | `SlidingTabs` | Switches between searchable stock catalog, visual warehouse bin matrices, batch intake, and new SKU registration. |
| **`Add Batch`** | Top-Right Utility | Opens **`Purchase Intake`** form directly. |
| **`Transfer Godam`** | Top-Right Utility | Opens global Transfer Stock modal. |
| **Multi-Facet Filter Bar (`/`, `Brand`, `Category`, `Size`, `Godam`)** | `Stock & Valuation` | Simultaneously filters inventory table & mobile cards across Brand, Category, Size, and per-Godam availability (`in G1..G5`). |
| **`+ Batch` (`+ Add Batch` on Mobile)** | Every SKU Row / Card | Switches straight to **`Purchase Intake`** **pre-selected to that exact SKU** and pre-filled with its current avg cost. |
| **`Transfer`** | Every SKU Row / Card | Opens **Transfer Stock** modal **pre-selected to that exact SKU** showing live `G1..G5` counts. |
| **`All stock` \| `Radiators` \| `Tanks (Kg)` \| `Hose Pipe` \| `Heat Exchangers`** | `Godams (G1–G5)` | Filters warehouse bin utilization grids (`Used`, `Free`, `Inbound`) and top-value SKU lists across `G1`–`G5`. |
| **`Receive`** | `Godams (G1–G5)` Inbound Banner | One-click receives an `In Transit` shipment directly into that Godam, adding units & recalculating weighted avg cost. |
| **`Receive Stock & Update Avg Cost` / `Cancel`** | `Purchase Intake` | Executes Moving Weighted Average costing formula (`computeWeightedAverageCost`), adds batch record, and returns to catalog. |
| **`Save SKU to Catalog` / `Cancel`** | `+ New SKU` | Validates via `CreateProductSchema` (`Zod`) across all 6 Maxim divisions (`pc` or `kg`), allocates initial stock into chosen Godam (`G1–G5`), and saves. |

---

### 4.7 Module 6 — Auto-Ledgers & Payables (`/ledgers` · `LedgerView.tsx`)
| Control / Button | Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`Customer Receivables` \| `Supplier Payables`** | `SlidingTabs` | Switches between customer debtor khata ledgers and supplier/mill creditor payables. |
| **`All Customer Accounts` + Each Party Row** | Left Party List | Filters Ledger Statement (`Auto-Ledger Statement`) on the right AND automatically sets `payCustomerId` in the collection form to that customer. |
| **Per-Party `WhatsAppLogo` Button** | Left Party Row | Sends complete formatted Khata Balance summary (`Total Billed`, `Paid`, `Net Receivable` / `Advance`) on WhatsApp. |
| **`Quick Fill` (`Full Due`, `Half`, `50k`)** | `Record Payment / Advance` Form | Populates `Amount` box in 1 click from selected party's live remaining balance. |
| **`Update Ledger & Cash Drawer`** | `Record Payment / Advance` Form | Records `Payment` or `Advance` (`Cash` or `Bank`), updating customer balance, Cash Drawer/Bank, and Daily Receivable metrics simultaneously. |
| **`Create Party Ledger`** | `Add Party Account` Form | Adds a new wholesale customer with city, WhatsApp phone, and `Start Software` opening balance. |
| **`Settle Supplier Payable`** | `Supplier Payables` Tab | Records Cash/Bank settlement against vendor balance (`Pak Copper`, `Sargodha Industrial Alloys`) and appends journal entry. |

---

### 4.8 Module 7 — Cash Drawer, Expense Sheet & Shift Z-Report (`/cash` · `CashExpenseView.tsx`)
| Control / Button | Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`Record Expense & Deduct Drawer`** | `Add Expense Sheet Voucher` Form | Validates category, amount, date, and source (`Cash Drawer` vs `Bank Account`), logging voucher and deducting live liquidity immediately. |
| **`Match Drawer`** | `Shift Closing / Drawer Z-Report` | Copies exact computed `Cash in Drawer` (`expectedCash`) into `Physical Counted Cash` in 1 click, zeroing variance. |
| **`Log Shift Z-Report`** | `Shift Closing / Drawer Z-Report` | Saves signed operator Z-Report (`SHF-90X`) recording expected cash, physical cash, variance, and bank total into closed shifts history. |

---

### 4.9 Module 8 — Reporting, Forecasting & Exports (`/reporting` · `ReportingView.tsx`)
| Control / Button | Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`Monthly Summary` \| `Product Forecasting` \| `Customer-Wise Profit`** | `SlidingTabs` | Switches between Financial Executive Summary + Margin Gauge + 9-Week Heatmap, SKU Velocity Bars, and Customer Profit Table. |
| **`Export Excel (.xlsx)`** | Top-Right Bar (Owner/Manager) | Downloads formatted 4-sheet `.xlsx` report (disabled safely when active role is `billing_clerk`). |
| **`CSV`** | Top-Right Bar | Exports instantaneous `radiator-erp-monthly-summary.csv`. |
| **`Daily (Today)` \| `Monthly` \| `Custom Range`** | `Product Forecasting` | Filters hot-product sales velocity (`unitsSold`, `revenue`, `profit`) across Today, full Month, or custom `Start` → `End` date inputs. |

---

### 4.10 Module 9 — Opening Setup, RBAC, Backup Vault & 404 (`/setup` · `SetupOpeningView.tsx` & `NotFoundView.tsx`)
| Control / Button | Location | Exact Action Performed |
| :--- | :--- | :--- |
| **`Save Opening Balances`** | `Start Software` Form | Saves Opening Cash, Opening Bank, Opening Payables, and Fiscal Start Date (`OpeningBalanceSchema`). |
| **`Operator Role` Selector** | `Operator Role & RBAC Profile` | Switches active profile (`owner`, `manager`, `billing_clerk`, `godam_keeper`) adjusting permissions (e.g. Excel export gating). |
| **`Link PC Backup Folder` / `Relink`** | `Automatic Backup Vault` (Chromium Desktop) | Prompts `showDirectoryPicker` so every posted invoice auto-writes `.json` + `.sql` files into `MAXIM_ERP_BACKUP/ORDERS/YYYY/MONTH/YYYY-MM-DD/INV-XXXX/`. |
| **`Export Full Vault (.json)`** | `Automatic Backup Vault` | Downloads complete serialized archive (`products`, `customers`, `suppliers`, `invoices`, `ledgerEntries`, `expenses`, `shifts`, `openingBalances`). |
| **`Restore Vault (.json)`** | `Automatic Backup Vault` | Opens file picker, validates JSON structure via `parseFullErpJsonBackup`, and restores all ERP state live into Zustand + IndexedDB. |
| **`Flush Sync Queue`** | `Automatic Backup Vault` | Manually flushes pending IndexedDB offline mutations (`flushSyncQueue`) when online/configured. |
| **`Clear Outbox`** | Appears when `pendingSyncCount > 0` | Clears queued local outbox items manually. |
| **`Reset to Initial Factory Data`** | Setup Bottom Right | Restores Maxim Thermal seeded demonstration dataset across all stores & approvals. |
| **`Back to Dashboard`** | `NotFoundView.tsx` (`/404`) | Safely returns unrecognized paths back to `/`. |

---

## 5. Zero-Mouse Keyboard Reference (`src/utils/keyboard.ts`)

| Keys | Scope | Behavior |
| :--- | :--- | :--- |
| **`Ctrl+K`** or **`/`** | Global (outside inputs) | Opens Command Search cleanly (`Escape` closes & clears query). |
| **`?`** | Global (outside inputs) | Opens Keyboard Shortcut Cheat-Sheet modal. |
| **`Alt+1` … `Alt+9`** | Global | Jumps straight to Overview (`1`), Approvals (`2`), Calendar (`3`), Invoices (`4`), Stock/Godams (`5`), Ledgers (`6`), Cash (`7`), Reports (`8`), Setup (`9`). |
| **`Alt+N`** / **`Alt+T`** | Global | Opens **New Invoice Builder** (`Alt+N`) / **Transfer Stock** modal (`Alt+T`). |
| **`J / ↓`**, **`K / ↑`**, **`R / Enter`**, **`P`**, **`N`** | `Invoice desk` | Browse bills (`J`/`K`), open Receipt (`R`/`Enter`), open Record Payment (`P`), open Builder (`N`). |
| **`F2`** & **`Ctrl+Enter`** | `New Invoice Builder` | Add item line (`F2`) and Post Invoice & Open Receipt (`Ctrl+Enter`). |
| **`T`**, **`P`**, **`D`**, **`Esc`** | `Receipt Modal` | Toggle 80mm Thermal (`T`), Print (`P`), PDF (`D`), Close (`Esc`). |
| **`J / →`**, **`K / ←`**, **`A`**, **`X`** | `Approvals` | Select card (`J`/`K`), Approve (`A`), Reject (`X`). |
| **`← / → / ↑ / ↓`**, **`V`** | `Calendar` | Navigate day cells smoothly and toggle Month ↔ Agenda (`V`). |
| **`/`** | `Inventory` & `Invoice desk` | Focuses SKU search bar or Invoice search bar with zero character leakage. |

---

## 6. Acceptance Criteria & Quality Gates

1. `npm run verify` exits `0` cleanly (`eslint .` zero errors/warnings, `vitest run` 100% pass across pure costing/inventory/ledger/aging/health/approval logic, `tsc --noEmit`, and `vite build` PWA generation).
2. Zero console errors and zero page-level horizontal overflow across Desktop (`1440×900`) and Mobile Dark Mode (`390×844`).
3. Every interactive control, navigation trigger, deep-link, form, and keyboard shortcut maps to live domain state or real file/print/WhatsApp output — **zero fake buttons**.
4. Synchronized semantic versioning across `package.json`, `public/version.json`, and `CHANGELOG.md` (`npm run bump`), validated in `.github/workflows/ci-security.yml`.
