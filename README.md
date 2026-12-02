<p align="center">
  <img src="public/brand/maxim-logo-cutout.png" alt="Maxim Thermal Engineering" width="280" />
</p>

<h1 align="center">Maxim Thermal Engineering — Radiator Factory ERP</h1>

<p align="center">
  <strong>Production-hardened Manufacturing &amp; Wholesale Distribution ERP (Phone &amp; PC PWA)</strong><br />
  Fusing the <strong>Invelo</strong> operational workspace UX with <strong>Maxim Thermal Engineering's</strong> industrial radiator, tank, hose-pipe &amp; heat-exchanger operations across Godams <code>G1–G5</code>.
</p>

<p align="center">
  <a href="https://radiatorfactoryerp.vercel.app/"><img src="https://img.shields.io/badge/Live_App-Vercel_Production-0d7a4e?style=for-the-badge" alt="Live Production" /></a>
  <img src="https://img.shields.io/badge/Version-v1.0.0-c62828?style=for-the-badge" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/Stack-React_19_+_TypeScript-0f2a4d?style=for-the-badge" alt="React 19 TypeScript" />
  <img src="https://img.shields.io/badge/Offline-IndexedDB_+_PWA-1e4f8a?style=for-the-badge" alt="IndexedDB PWA" />
</p>

---

## 1. How the Invelo UI Blueprint Fits Maxim Thermal Engineering's Scope

Every interaction pattern shown in the **Invelo** UI concept (Overview + Receivables Health Gauge, Approvals Queue, Interactive Schedule Calendar, and Master-Detail Invoice Desk) has been adapted 1-to-1 to **Maxim Thermal Engineering's** real factory workflows — replacing generic agency mock names with Pakistani industrial clients, 5-Godam (`G1–G5`) stock matrices, dual-unit (`pc`/`kg`) radiator billing, and automatic khata ledgers:

| Invelo UI Module | Maxim Factory ERP Equivalent | Live Business Impact |
| :--- | :--- | :--- |
| **Expanding Top Capsule Nav** | Centered **Navy (`#0f2a4d`) Capsule Pill** with spring-animated **Crimson (`#c62828`)** active expansion & live badges (`Approvals`, `Godams`, `Ledgers`) | Single-click navigation across 8 workspace views + mobile thumb dock & horizontal pill strip |
| **Overview (`/`): Health & Next Up** | Live **Receivables Health Semicircular Gauge** (collection rate, days to clear khata, overdue &gt; 14d), **Next Up** factory checklist, **2×2 Bento KPIs**, top dealer bars, and **G1–G5 Warehouse Strip** | Surface bottlenecks immediately: jump straight from alerts to `Approvals`, `Calendar`, `Ledgers`, or `Godams` |
| **Approvals (`/approvals`)** | Owner sign-off workflow for **Khata Discounts (`DSC-*`)**, **Freight & Petty Expenses (`EXP-*`)**, **Godam Write-Offs (`WRF-*`)**, and **Stock Transfers (`TRF-*`)** | Approving atomically updates Cash Expenses, Godam stock (`G1–G5`), or Customer Ledgers — with instant Sonner **Undo** |
| **Calendar (`/calendar`)** | Interactive Month & Agenda schedule aggregating **Khata Due Dates**, **Inbound Container ETAs (`G1–G5`)**, **Payables**, and **FBR Tax / Cycle Counts** | Receive arriving containers directly into warehouse inventory or dispatch 1-click **WhatsApp** payment reminders |
| **Invoice Desk (`/invoices`)** | **Total Unpaid** 4-segment bar + Searchable Invoice Queue + Right-side Live Detail Sheet with **5-Step Lifecycle Stepper** (`Created → Dispatched → Delivered → Due → Paid`), **New Invoice Builder (`pc`/`kg` · Strict Godam check + 1-click Alternate Switch · Credit Due Date)**, **Aging (AR)**, and **Reminders** | Record cash/bank installments inline, print/download **A4** or **80mm Thermal** receipts with QR + barcodes + Amount in Words |
| **Stock & 5 Godams (`/stock`)** | Interactive bay bin grids (`Used`, `Free`, `Inbound`) across `G1`–`G5`, 5-dot SKU heatstrips, Moving Weighted Average Costing, **TanStack Table v9** pagination/sorting, and `+ New SKU` intake | Handles 10,000+ SKUs smoothly & prevents accidental wrong-godam dispatch via strict error + manual alternate switching |
| **Setup & Device Identity (`/setup`)** | Opening Cash/Bank/Payable + **Per-SKU/Godam Opening Stock Handover**, **Registered Terminal/Device Name**, Better Auth RBAC roles, & **3-Tier Backup Vault** | Notifies the Owner with exact terminal/device name whenever any action happens across factory stations |

---

## 2. How It Is Engineered & Implemented

```mermaid
flowchart LR
    UI["Invelo x Maxim UI<br/>(React 19 + TanStack Query/Table + Tailwind v4)"] --> Store["Zustand Store + Zod Schemas<br/>(src/store/useErpStore.ts)"]
    Store --> Engines["Pure Domain Engines<br/>(costing · strict inventory · ledger · due-date analytics)"]
    Store --> IDB["IndexedDB Persistence & Rolling Auto-Backup<br/>(idb-keyval + showDirectoryPicker PC folder)"]
    Store --> Sync["Offline Outbox Queue<br/>(src/utils/safeSync.ts -> /api/erp/*)"]
    Sync --> API["Hono REST API + Better Auth RBAC<br/>(api/index.ts · src/server/)"]
    API --> PG["Neon Serverless Postgres + Drizzle ORM<br/>(FOR UPDATE ACID transactions · Nightly pg_dump)"]
    Store --> Docs["Exports & Print<br/>(jsPDF A4 / 80mm Thermal · ExcelJS · WhatsApp)"]
```

- **Pure Tested Business Logic (`src/engine/`):** Weighted average costing, strict multi-godam availability checking (`checkGodamStockAvailability`), khata customer balance calculation, Credit due-date aging buckets, and receivables health scoring live in pure TypeScript modules covered by Vitest tests.
- **Full-Stack Neon + Drizzle + Hono + Better Auth (`src/db/`, `src/server/`, `api/`):** Uses `@neondatabase/serverless` (`Pool` + `drizzle-orm/neon-serverless`) with row-level `SELECT ... FOR UPDATE` ACID transactions, `better-auth` role sessions, cross-device `owner_alerts` stamped with `X-Device-Name`, and graceful fallback to Standalone IndexedDB mode when `DATABASE_URL` isn't provisioned yet.
- **Zero-Data-Loss 3-Tier Backup Vault (`src/utils/autoBackup.ts`, `.github/workflows/nightly-backup.yml`):** Every invoice, approval, intake, or payment writes a rolling IndexedDB JSON snapshot, supports direct desktop folder sync via File System Access (`showDirectoryPicker`), provides full `.json` vault export/restore, and schedules nightly compressed Postgres `.sql.gz` backups via GitHub Actions.
- **Hardened Security & Version Enforcement (`vercel.json`, `VersionGate.tsx`, `scripts/bump.cjs`):** Enforces strict CSP (`connect-src 'self'`), HSTS, `X-Frame-Options: DENY`, Better Auth session & RBAC role validation, and automatic client version checking against `/version.json`.

---

## Project Structure

```text
RADIATOR-FACTORY-ERP/
├── AGENTS.md                           # Mandatory AI Agent & Collaborator operating rules
├── CONTRIBUTING.md                     # Setup, verify & release guide
├── drizzle.config.ts                   # Drizzle Kit PostgreSQL migration config
├── api/index.ts                        # Vercel Function entry wrapping Hono app
├── .github/workflows/nightly-backup.yml# Automated nightly pg_dump backup archive
├── src/
│   ├── db/                             # Neon pool, Drizzle schema (16 tables) & Better Auth
│   ├── server/                         # Hono routers, RBAC + X-Device-Name middleware, ACID tx
│   ├── engine/                         # Pure costing, G1-G5 inventory, ledger, analytics & Vitest suite
│   ├── lib/apiClient.ts                # Registered device identity & /api client
│   ├── schemas/                        # Zod validation schemas & domain models
│   ├── store/useErpStore.ts            # IndexedDB-persisted Zustand store + alerts + sync outbox
│   ├── utils/                          # autoBackup, safeSync, versionEnforcer, idbStorage, whatsapp, exportPdf, exportExcel
│   ├── components/                     # TopNav, DataTable (TanStack Table v9), FloatingDock, ReceiptModal, VersionGate
│   └── views/                          # Dashboard, Approvals, Calendar, Invoices, Inventory, Godams, Ledgers, Cash, Reports, Setup
└── vercel.json                         # Security headers & /api/* + SPA rewrites
```

---

## Quick Start & Quality Gates

```bash
# 1. Install exact locked dependencies
npm ci

# 2. Run local development server
npm run dev

# 3. Run full mandatory verification suite (ESLint 0 warnings + Vitest + tsc --noEmit + Vite PWA build)
npm run verify

# 4. Bump synchronized version (package.json, public/version.json, CHANGELOG.md)
npm run bump
```

Live Production Deployment: **[https://radiatorfactoryerp.vercel.app/](https://radiatorfactoryerp.vercel.app/)**
