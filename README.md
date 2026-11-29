# Cadra — Radiator Factory ERP

A production-hardened **Manufacturing & Wholesale Distribution ERP** built with **React 19, TypeScript, Tailwind CSS v4, GSAP, Zustand, and Zod**—combining the clean **Cadra** operational interface with full factory domain workflows.

## Core Modules

- **Multi-Godam Inventory (`G1–G5`) & Bin Capacity:** Track stock across 5 godams (`G1`–`G5`) with interactive bay-utilization grids, inter-godam transfers, and instant filters by **Brand**, **Category** (`Radiator`, `Tank`, `Hose Pipe`), **Size**, and **Godam**.
- **Moving Weighted Average Costing:** Batch intake recalculates weighted average cost automatically and snapshots cost basis per invoice line.
- **Dual-Unit (`per pc` / `per kg`) Invoicing with Multi-Godam Fallback:** Bill radiators/hose pipes per piece or tanks per kilogram; if the selected godam is short, the fulfillment engine automatically splits remaining units across other godams. Supports both **Walking Customer** and **Named Party** accounts.
- **Auto-Ledgers & Daily Receivable:** Invoices, Cash/Bank installments, and Advances automatically update party receivables, Daily Receivable collections, and Walking Customer logs.
- **Cash Drawer & Expense Sheet:** Live Cash Drawer & Bank register synced with factory expenses (`Factory Labor`, `Electricity & Fuel`, `Freight & Cartage`, `Materials & Consumables`).
- **Analytics & Forecasting:** Stock Evaluation, Customer-Wise Monthly Profit Analysis, Product Sales Forecasting (Daily / Monthly / Custom Date Range), and Monthly Summary CSV export.

## Clean Project Structure

```text
RADIATOR-FACTORY-ERP/
├── .github/workflows/ci-security.yml   # Automated ESLint, Typecheck, Vitest, Build
├── public/                             # manifest.json, robots.txt, sitemap.xml, llms.txt
├── supabase/
│   ├── migrations/001_schema.sql       # PostgreSQL schema with strict RLS policies
│   └── tests/rls_security.test.sql     # pgTAP RLS assertions
├── src/
│   ├── engine/                         # Pure costing, G1-G5 inventory, ledger & analytics + Vitest suite
│   ├── schemas/                        # Zod validation schemas
│   ├── store/                          # Persisted Zustand ERP store
│   ├── components/                     # GSAP slidePill tabs, TopNav, FloatingDock, Charts, ErrorBoundary
│   └── views/                          # Dashboard, Inventory, Godams, Invoices, Ledgers, Cash, Reporting, Setup
├── journal.md                          # Architectural whys & hows
├── vercel.json                         # Security headers (CSP, HSTS, X-Frame-Options, nosniff)
└── vite.config.ts                      # Production build (sourcemap: false)
```

## Verification Commands

```bash
npm install
npm run lint     # ESLint + security rules
npm test         # Vitest unit & negative validation tests
npm run build    # Strict tsc --noEmit + Vite production bundle
```
