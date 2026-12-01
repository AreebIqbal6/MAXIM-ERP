# Maxim Thermal Engineering — Radiator Factory ERP

Production-hardened **Manufacturing & Wholesale Distribution ERP** built for **Maxim Thermal Engineering** (**Phone & PC PWA**), combining an airy Cadra workspace layout with Maxim's industrial palette (`#c62828` crimson, `#0f2a4d` navy, `#f3f4f6` steel canvas).

## Core Modules

- **Multi-Godam Inventory (`G1–G5`) & Bin Matrices:** Track live bay utilization (`Used`, `Free`, `Inbound` shipments with 1-click receive), inter-godam transfers, per-SKU 5-dot heatstrips, `+ New SKU` intake across 6 divisions (*Radiator, Tank, Hose Pipe, Heat Exchanger, Oil Cooler, Condenser Coil*), and filters by **Brand**, **Category**, **Size**, and **Godam**.
- **Moving Weighted Average Costing:** Batch intake recalculates weighted average cost atomically and snapshots cost basis per invoice line.
- **Dual-Unit (`per pc` / `per kg`) Invoicing & DMS-Grade A4/Thermal Receipts:** Supports **Walking Customer** and **Named Party** accounts with multi-godam fallback split, paginated A4 + 80mm Thermal receipts featuring QR verification, vector barcodes, **Amount in Words**, Khata balances, 1-click **PDF**, **SQL/JSON Backup**, and **WhatsApp** dispatch.
- **Auto-Ledgers & Payables:** Invoices, Cash/Bank installments, Advances, and Supplier Settlements automatically update Receivable/Payable balances and Daily Collections, paired with 10-dot settlement cadence strips.
- **Cash Drawer, Shift Z-Report & Expense Sheet:** Live Cash Drawer & Bank reconciliation with physical cash count variance logging.
- **Analytics, Activity Heatmaps & Forecasting:** 9-Week Dispatch Activity Dot Matrix, Customer-Wise Profit Analysis, Product Sales Forecasting (Daily / Monthly / Custom), and lazy-loaded **Excel (`.xlsx`)** + **CSV** exports.
- **Auto-Backup Vault & Offline Cloud Sync:** Persists in **IndexedDB** (`idb-keyval`), records rolling backup snapshots on every transaction, supports direct desktop folder auto-saving (`showDirectoryPicker`), and auto-flushes offline queues on reconnect.

## File Structure

```text
RADIATOR-FACTORY-ERP/
├── AGENTS.md                           # Mandatory AI Agent & Collaborator operating contract
├── CONTRIBUTING.md                     # Setup, verify & release guide
├── design.md                           # Cadra shell x Maxim Thermal design tokens & specs
├── scripts/bump.cjs                    # Synced version bumper (package.json, version.json, CHANGELOG.md)
├── .github/workflows/ci-security.yml   # Security audit, tag alignment, ESLint, tsc, Vitest, Build
├── supabase/
│   ├── migrations/001_schema.sql       # PostgreSQL schema with strict RLS
│   ├── migrations/002_rpc_and_rbac.sql # user_roles RBAC, immutable ledger trigger, ACID RPCs
│   └── tests/rls_security.test.sql     # pgTAP RLS assertions
├── src/
│   ├── engine/                         # Pure costing, G1-G5 inventory, ledger & analytics + Vitest suite
│   ├── schemas/                        # Zod validation schemas
│   ├── lib/supabase.ts                 # Optional Supabase client bridge
│   ├── store/useErpStore.ts            # IndexedDB-persisted Zustand store + rolling backup triggers
│   ├── utils/                          # autoBackup, safeSync, versionEnforcer, idbStorage, whatsapp, exportPdf, exportExcel, currency
│   ├── components/                     # SlidingTabs, TopNav, FloatingDock, MobileBottomNav, ReceiptModal, ActivityDotMatrix, Charts, VersionGate
│   └── views/                          # Dashboard, Inventory, Godams, Invoices, Ledgers, CashExpense, Reporting, SetupOpening, NotFound
└── vercel.json                         # Strict CSP, HSTS, X-Frame-Options, SW no-cache headers
```

## Quick Start & Verification

```bash
npm ci           # Install exact locked dependencies
npm run dev      # Start local dev server
npm run verify   # Run ESLint (0 warnings), Vitest, strict tsc --noEmit, and Vite PWA build
npm run bump     # Bump patch version cleanly across package.json, version.json, and CHANGELOG.md
```
