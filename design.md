---
name: Maxim Thermal Engineering — Cadra Hybrid ERP Design System
shell: Cadra Capsule Shell (20px cards, GSAP sliding pills, Floating Dock, Mobile Bottom Bar)
theme: Maxim Thermal Engineering (Steel Grey Canvas, Thermal Crimson #c62828, Engineering Navy #0f2a4d)
client: Maxim Thermal Engineering
tagline: RADIATORS, COILS, & HEAT EXCHANGER SOLUTIONS
website: https://www.maximthermalengg.com/
assets:
  logoPrimary: /brand/maxim-logo.webp
  favicon: /brand/maxim-favicon.png
  mapTexture: /brand/maxim-map-texture.png
colors:
  # Cadra Surface Architecture + Maxim Thermal Engineering Palette (Light Mode)
  canvas: '#f3f4f6'
  surface: '#ffffff'
  surface-subtle: '#f3f5f8'
  surface-muted: '#e6e9ef'
  surface-pill-track: '#ffffff'
  surface-subpill-track: '#ebedf2'
  active-pill: '#0f2a4d'
  on-active-pill: '#ffffff'

  # Cadra KPI Hero & Accent Cards — Re-themed to Maxim Navy + Crimson
  kpi-hero-bg: '#0f2a4d'
  kpi-hero-text: '#ffffff'
  kpi-hero-muted: '#b9cce4'
  kpi-accent-bg: '#eaf0f8'
  kpi-accent-text: '#0f2a4d'
  kpi-accent-muted: '#425b7d'

  # Brand & Semantic Accents (Extracted directly from maximthermalengg.com)
  primary: '#c62828'
  primary-hover: '#a51f21'
  primary-soft: 'rgba(198, 40, 40, 0.12)'
  on-primary: '#ffffff'

  secondary: '#0f2a4d'
  secondary-blue: '#1e4f8a'
  secondary-soft: 'rgba(15, 42, 77, 0.10)'

  whatsapp: '#25d366'
  whatsapp-hover: '#1ebe5a'
  success: '#0d7a4e'
  success-soft: 'rgba(13, 122, 78, 0.12)'
  warning: '#b45309'
  warning-soft: 'rgba(180, 83, 9, 0.12)'
  danger: '#c62828'

  # Typography & Ink Hierarchy
  ink-strong: '#000000'
  ink-primary: '#212121'
  ink-secondary: '#3b4250'
  ink-muted: '#6b7280'
  border-subtle: 'rgba(15, 42, 77, 0.08)'
  border-strong: 'rgba(15, 42, 77, 0.16)'

  # Dark Mode Counterparts (Evening / Low-Light Workshop Mode)
  dark-canvas: '#101216'
  dark-surface: '#181b21'
  dark-surface-subtle: '#1f232b'
  dark-active-pill: '#c62828'
  dark-kpi-hero-bg: '#14233c'
  dark-kpi-accent-bg: '#1c2533'
  dark-border: 'rgba(255, 255, 255, 0.09)'
  dark-ink-primary: '#f3f4f6'
  dark-ink-muted: '#9ca3af'

typography:
  fontFamily: '"Nunito Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif'
  fontMono: '"JetBrains Mono", ui-monospace, monospace'
  page-title:
    fontSize: 28px
    fontSizeMobile: 22px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.025em
  kpi-figure:
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 36px
    fontVariantNumeric: tabular-nums
  card-title:
    fontSize: 15px
    fontWeight: '700'
    lineHeight: 22px
  body-md:
    fontSize: 13.5px
    fontWeight: '400'
    lineHeight: 21px
  label-xs:
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.04em

radii:
  card: '20px'        # Preserves Cadra signature card geometry
  panel: '14px'       # Inner summary tiles & filter containers
  control: '10px'     # Crisp form inputs
  pill: '9999px'      # Preserves Cadra capsule nav & action pills
  accent-bar: '2px'   # 3px Maxim crimson section bars

shadows:
  card: '0 1px 2px rgba(15, 42, 77, 0.04), 0 6px 20px rgba(15, 42, 77, 0.035)'
  pill: '0 1px 3px rgba(15, 42, 77, 0.05), 0 4px 12px rgba(15, 42, 77, 0.03)'
  dock: '0 10px 28px rgba(15, 42, 77, 0.24), 0 2px 6px rgba(0, 0, 0, 0.14)'
  tooltip: '0 8px 24px rgba(15, 42, 77, 0.14), 0 2px 6px rgba(15, 42, 77, 0.06)'

spacing:
  base: 4px
  gutter-desktop: 16px
  gutter-mobile: 12px
  header-height-desktop: 72px
  header-height-mobile: 60px
  mobile-bottom-bar: 64px
  container-max: 1380px
---

# Maxim Thermal Engineering — Cadra Hybrid ERP Design System (`design.md`)

## Architecture Thesis: Cadra Shell × Maxim Thermal Theme

We preserve **100% of Cadra's ergonomic workspace geometry**—floating `20px` rounded cards, GSAP-animated `SlidingTabs` capsule bars, compact top utility bar, floating desktop dock, crisp breadcrumbs, and multi-tile KPI hierarchy—while infusing it completely with **Maxim Thermal Engineering's official brand identity, palette, and Phone + PC capabilities**:

1. **Cadra Structural Soul Kept Intact:**
   - `20px` soft card corners (`.cadra-card`, `.cadra-kpi-hero`, `.cadra-kpi-accent`)
   - GSAP `slidePill()` elastic tab transitions (`TopNav`, `InventoryView`, `ReportingView`)
   - Floating dark left dock (`FloatingDock`) on `xl+` viewports
   - Airy steel canvas (`#f3f4f6`) separating pure white cards without visual clutter
2. **Maxim Thermal Engineering Theme Layer:**
   - **Logo Lockup:** Official `/brand/maxim-logo.webp` in the header (housed in a crisp `#ffffff` capsule in dark mode for 100% legibility) and printable/PDF A4 receipts.
   - **Primary Accent (`#c62828` Crimson):** All primary conversion actions (`+ New Invoice`, `Post Intake`, `Receive Payment`, active mobile FAB), section accent vertical bars (`3px × 18px`), alert dots, and profit-cost contrast curves use Maxim's exact `#c62828` crimson.
   - **Secondary Authority (`#0f2a4d` Engineering Navy):** Cadra's active navigation pill, Hero KPI card surface (`.cadra-kpi-hero`), table/card headings, and chart primary splines use Maxim's `#0f2a4d` navy paired with `#eaf0f8` ice-navy accent tiles.
   - **Subtle Branded Texture:** `/brand/maxim-map-texture.png` adds faint architectural depth inside the dark/navy Operations Hero card (`opacity: 0.08`) without competing with numbers.
   - **WhatsApp Green (`#25d366`):** 1-tap Share Bill / Udhaar Reminder pills on invoices and party ledgers.
3. **Phone + PC Resilience (Imported from DMS):**
   - Thumb-zone fixed mobile bottom nav (`< lg`) with `env(safe-area-inset-bottom)`
   - IndexedDB persistence (`idb-keyval`) + Offline network indicator + Version gate
   - Printable Maxim A4/80mm Receipt Modal + lazy-loaded PDF download (`jspdf` + `html-to-image`) + WhatsApp text share (`03xx → 923xx`)

## 1. Brand Identity & Grabbed Assets

This ERP is purpose-built for **Maxim Thermal Engineering** (`https://www.maximthermalengg.com/`), carrying the exact visual authority, precision engineering aesthetic, and industrial-corporate trust of their public flagship into daily factory, godam, and billing operations on **both Phone and PC**.

### Verified Brand Details
- **Company Name:** Maxim Thermal Engineering
- **Tagline:** `RADIATORS, COILS, & HEAT EXCHANGER SOLUTIONS`
- **Primary Positioning:** *"Powering Performance Through Efficient Cooling"*
- **Operational Sites (Real-World Mapping to Godams / Branches):**
  - **Head Office (Karachi):** Plot #257, Sector 5, Korangi Industrial Area, Karachi
  - **Workshop (KHI):** L-68, Sector 48 "C", near Coast Guard, Korangi
  - **Factory (Faisalabad):** 3 km 76 R.B Rasool Pur, Sheikhupura Road, Faisalabad
  - **Workshop (Lahore):** Babu Sabu Band Rd, Shera Kot, Lahore
- **Official WhatsApp / Hotline:** `+92 331 2448064` (`https://api.whatsapp.com/send?phone=923312448064`)
- **Core Product Divisions (9 Official Lines):**
  1. Industrial Radiators (Diesel/Gas Engine, Remote Radiators, Turnkey)
  2. Heavy Machinery Radiators & Coolers (CAT, Komatsu, excavators, mining)
  3. Automotive Radiators (Passenger cars, three-wheelers, tractors)
  4. Heat Exchangers (Shell & Tube SS 316L, Air-Cooled, Fin-Tube)
  5. HVAC Solutions (AHUs, Chillers, Cooling Towers, Ducting)
  6. Oil / Air / Fuel Coolers (Atlas Copco, CompAir, Ingersoll Rand, Kaeser, BOGE)
  7. Condenser & Evaporator Coils (Copper Finned, Steam Condensing)
  8. Industrial Fabrication (Tanks, Skids, Structural Steel, Piping)
  9. Mechanical, Electrical & Civil Contracting

### Local Brand Assets Saved in Repository
All brand assets are stored under [`public/brand/`](file:///C:/Users/ESHOP/.gemini/antigravity/scratch/RADIATOR-FACTORY-ERP/public/brand):
- **Full Wordmark Lockup (1573×363 WebP):** `/brand/maxim-logo.webp`
- **Chevron Favicon (PNG):** `/brand/maxim-favicon.png`
- **World Map Dotted Texture (PNG):** `/brand/maxim-map-texture.png`

---

## 2. Visual Philosophy: Architectural Thermal Precision

Maxim Thermal Engineering's UI looks unmistakable because it rejects soft, generic SaaS fluff (no pastel purple buttons, no blurry floating blobs, no bubbly `24px` corners). Instead, it embodies **machined precision**:

1. **Crisp High-Contrast Surfaces:** Pure white (`#FFFFFF`) operational cards layered on cool brushed-steel grey (`#F3F4F6`) bands, anchored by razor-thin `1px solid #E0E0E0` structural rules.
2. **Sharp Architectural Corners (`0px`–`2px`):** Buttons, inputs, KPI tiles, and data cards use sharp `0px` (or micro `2px`) edges that echo machined radiator cores and engineering blueprints. Only status dots, counter rings, and floating WhatsApp/mobile dock actions use pill/circle geometry.
3. **The Signature `#C62828` Crimson + `#0F2A4D` Navy Dual-Accent Grammar:**
   - **Thermal Crimson (`#C62828`):** Reserved exclusively for primary actions (*Create Invoice*, *Post Intake*, *Receive Payment*), the right-edge header action block, active navigation underlines, `4px` vertical section bars, and solid red category highlight blocks.
   - **Engineering Navy (`#0F2A4D`):** Used for card titles, category/godam badges (`G1`–`G5`), secondary outlines, summary headers, and structural contrast against red.
   - **WhatsApp Signal Green (`#25D366`):** Used solely for 1-tap WhatsApp bill & ledger dispatch actions.
4. **Structured Attribution Strips (`#F3F5F8`):** Matching Maxim's project cards, operational ERP cards place clean summary/customer/godam attribution metadata inside a cool `#F3F5F8` footer band at the bottom of the card.

---

## 3. Color Tokens & Contrast Rules

| Token | Hex | Usage | Contrast Pairing |
|---|---|---|---|
| `--bg-canvas` | `#ffffff` | Main app canvas & primary cards | Text `#212121` / `#000000` |
| `--bg-band` | `#f3f4f6` | Page stage & dashboard section background | White `#ffffff` cards sit on top |
| `--bg-rail` | `#f5f5f5` | Sub-navigation rails & tab containers | Active tab `#ffffff` or `#c62828` |
| `--bg-strip` | `#f3f5f8` | Card footer strips & table header rows | Text `#0f2a4d` / `#3b4250` |
| `--brand-red` | `#c62828` | Primary CTAs, active nav bar, `4px` left bars | Always `#ffffff` text (`5.6:1` AAA/AA) |
| `--brand-red-hover` | `#a51f21` | Hover/pressed state on crimson CTAs | Always `#ffffff` text |
| `--brand-navy` | `#0f2a4d` | Card headings, category badges, totals | Text `#ffffff` on solid navy (`13.8:1`) |
| `--brand-navy-mid` | `#1e4f8a` | Secondary links, secondary chart lines | Text `#ffffff` or on `#ffffff` |
| `--ink-strong` | `#000000` | Header links, monetary grand totals | On `#ffffff` / `#f3f4f6` |
| `--ink-primary` | `#212121` | Section headings, SKU names, table values | On `#ffffff` / `#f3f4f6` |
| `--ink-body` | `#616161` | Secondary descriptions, notes | On `#ffffff` |
| `--ink-muted` | `#757575` | Unit captions, timestamps, index numbers (`01 / 05`) | On `#ffffff` |
| `--line` | `#e0e0e0` | `1px` card borders, form inputs, table dividers | — |
| `--wa-green` | `#25d366` | WhatsApp share pill ("Send Invoice on WhatsApp") | Dark ink `#0b2e19` or crisp icon + white on `#15803d` |

> **Dark Mode Policy (Workshop / Night Shift):** Toggleable via `data-theme="dark"` with zero FOUC (`localStorage` pre-boot script in `index.html`). Maps `#FFFFFF` → `#191C22`, `#F3F4F6` → `#111317`, `#E0E0E0` → `#2C313C`, and lightens navy titles from `#0F2A4D` to `#93C5FD` while keeping `#C62828` crimson CTAs consistent.

---

## 4. Typography & Numerical Discipline

* **Primary Typeface:** `Nunito Sans Variable` / `Nunito Sans` (self-hosted `.woff2` preferred in production for offline PWA speed, fallback to `Inter, system-ui, sans-serif`).
* **Monospace / SKU & Bill Numbers:** `JetBrains Mono` / `ui-monospace` with `font-variant-numeric: tabular-nums` so invoice rates, weights (`kg`), quantities (`pc`), and `Rs` column totals align vertically to the pixel.

### Signature Typographic Motifs
1. **Barred Section Headers:** Every major module header features a **`4px × 24px` solid `#C62828` vertical bar** on the left, uppercase `800` weight text, and `0.02em` letter-spacing (e.g., `| MULTI-GODAM INVENTORY`).
2. **Crimson Index Counter (`01 / 07`):** Bold `#C62828` numerator + muted `#757575` denominator above key workspace stages and Godam bay headers.
3. **Solid Red Highlight Tag (`h3.tag-red`):** Uppercase `900`-weight `#FFFFFF` text inside a tight `#C62828` block (`padding: 4px 12px`) for urgent callouts like `G1 MAIN GODAM` or `MULTI-GODAM SPLIT`.
4. **Red Chevron Specs (`>`):** List items inside specs and bill summaries use crisp `#C62828` chevron markers rather than generic circles.

---

## 5. Layout Architecture: Desktop (PC) vs Mobile (Phone)

### 5.1 Desktop (`>= 1024px` — Counter Billing PC & Manager Workstation)
* **Sticky Precision Top Header (`88px` height, `#FFFFFF`, `1px` bottom shadow):**
  - **Left:** Official Maxim Thermal Engineering lockup (`/brand/maxim-logo.webp`, `210px–240px` wide) linking to Dashboard.
  - **Center:** Crisp horizontal text navigation (`Dashboard`, `Stock & Godams`, `Invoices`, `Ledgers`, `Cash & Expenses`, `Reporting`, `Setup`) with Maxim's **animated `#C62828` `2px` bottom underline** (`scaleX(0 → 1)`).
  - **Right Controls:** Quick Search trigger (`Ctrl+K`), Theme toggle (`Sun`/`Moon`), Online/Sync status dot, and Maxim's **signature edge-to-edge solid `#C62828` CTA block** (`height: 88px`, `min-width: 170px`, white text: **`+ New Invoice >`**).
* **Secondary Tab Rails (`#F5F5F5`):** Inside modules (e.g., *Inventory → Stock Sheet / Purchase Intake / Godams G1–G5*), crisp rectangular `#FFFFFF` active tabs with `#C62828` top/bottom border rules.
* **Grid System:** `12-column` fluid layout inside `max-width: 1400px` with `24px` gutters.

### 5.2 Mobile (`< 1024px` — Phone Field Sales, Godam Keepers & Owner On-the-Go)
* **Compact Top Header (`64px` height):** Maxim chevron emblem + compact wordmark on left, Search + Sync Status + Theme button on right, Hamburger menu for secondary routes (`Reporting`, `Setup`, `Transfers`).
* **Fixed Thumb-Zone Bottom Bar (`height: 64px + env(safe-area-inset-bottom)`):**
  - 5 core thumb targets (`min-height: 44px`): **Home**, **Stock**, **+ Invoice** (solid `#C62828` center action tile), **Ledgers**, **Cash**.
* **Responsive Table-to-Card Transformation (`< 768px`):**
  - Wide financial/inventory tables automatically stack into **Maxim Project-Style ERP Cards**:
    - White surface, `1px solid #E0E0E0`, subtle `#0F2A4D1A` drop shadow.
    - Top header row: SKU / Invoice # in `#0F2A4D` bold + Godam badge (`G1`–`G5`).
    - Middle grid: 2-column key-value pairs (`Qty / Kg`, `Avg Cost`, `Sell Rate`, `Profit`).
    - Bottom `#F3F5F8` attribution strip: Customer / Party name + 1-tap **WhatsApp** (`#25D366`) & **PDF** buttons.
* **Mobile Safe Guards:** `viewport-fit=cover`, `overscroll-none`, touch inputs minimum `44px` height, `inputmode="decimal"` for weights/prices, `inputmode="numeric"` for quantities.

---

## 6. ERP Module UI Patterns

### 6.1 Operations Dashboard (Command Center)
* **Top Architectural Hero Band (`#1B1D21` dark steel backdrop with `/brand/maxim-map-texture.png` subtle texture):**
  - Displays live total Inventory Evaluation (`Overall kitna maal hai`), Daily Receivable (`Walking + Party Recovery`), and Today's Net Profit with crisp white numbers and `#C62828` indicator accents.
* **Animated Precision Counters (Maxim About-Page Signature):**
  - Circular dashed-border stat rings (`1px dashed #E0E0E0`) with a subtle `#C62828` rotating arc accent for G1–G5 capacity utilization and monthly profit margin %.
* **Visual Charts:**
  - Revenue vs COGS & Expenses rendered strictly in **Brand Navy (`#0F2A4D`)** and **Thermal Crimson (`#C62828`)** (never generic blue/purple).

### 6.2 Multi-Godam Inventory (`G1`–`G5`) & Weighted Average Costing
* **5-Godam Switcher Strip:** Sharp rectangular tabs showing live piece/kg totals per Godam (`G1 Main`, `G2 Heavy`, `G3 Tanks`, `G4 Hose Pipe`, `G5 Dispatch`).
* **Smart Search Filter Bar (`Page 4` spec):** Filter pills in `#F1F3F6` (`#0F2A4D` active) filtering simultaneously by **Brand** (*King, Force, Superloads, Fauji, Commando*), **Category** (*Radiator, Tanks, Hose Pipe*), and **Core Size / Rows** (`26x25`, `4 Row`).
* **Weighted Average Preview Box:** During Purchase Intake, a bordered `#F3F5F8` live formula preview shows:
  `(Current Value + New Batch Value) ÷ Total Qty = New Avg Cost` before saving.

### 6.3 Dual-Unit (`pc` / `kg`) Invoice Builder & Multi-Godam Split
* **Line Item Builder:**
  - Inline unit toggle (`Per Pc` | `Per Kg`) automatically switches between `qty × rate` and `weightKg × ratePerKg` (for Tanks, e.g., `50 pcs → 500 kg`).
  - **Multi-Godam Fallback Banner:** When a selected Godam (`G1`) has fewer pieces than ordered, a bordered `#FDECEC` (`#C62828` left bar) inline alert lets the operator split the shortage to `G2`–`G5` with 1 click inside the same invoice.
* **Printable A4 & 80mm Thermal Receipt + WhatsApp Dispatch:**
  - Header carries the official **`/brand/maxim-logo.webp`** lockup, Karachi/Faisalabad/Lahore factory addresses, NTN/STRN slots, itemized `pc`/`kg` & Godam tags, previous ledger balance, net balance due, QR verification code, and 1-tap **Download PDF** + **Send on WhatsApp (`#25D366`)**.

### 6.4 Auto-Ledgers, Cash Drawer & Forecasting
* **Auto-Ledger Statement:** Crisp ledger table with `#0D7A4E` credit badges (`Payment` / `Advance`), `#C62828` debit badges (`Bill`), and bold `#0F2A4D` net receivable balance.
* **Cash Drawer Reconciliation Strip:** Dedicated top band comparing `Opening + Walking Bills + Recoveries − Cash Expenses = Expected Drawer Cash` separately from `Bank`.
* **Product Forecasting & Customer-Wise Profit:** Per-Day / Monthly / Custom range selector with Crimson/Navy bar & spline charts ranking **Hot Products** and monthly net profit per party (*"iss customer se monthly kitna kamaya"*).

---

## 7. Motion, Performance & Quality Standards

* **Easing Curve:** Architectural, crisp mechanical snap — `cubic-bezier(0.16, 1, 0.3, 1)` (`180ms`–`320ms`). Never floaty, bouncy, or linear.
* **Header Underline & Tab Slide:** Smooth GPU `transform: scaleX(...)` / GSAP `slidePill` (`0.28s`–`0.36s`), zero layout shift.
* **Accessibility (`WCAG 2.1 AA`):** Visible `2px solid #0F2A4D` (`#FFFFFF` in dark mode) `:focus-visible` outlines on every control; skip-to-content link; semantic `<header>`, `<nav>`, `<main>`, `<footer>`; `prefers-reduced-motion` disables counter arc rotation and transitions.
* **Print Stylesheet:** `@media print` strips navigation, dock, and mobile bars cleanly so A4 invoices and ledger statements print crisp monochrome-compatible black/crimson ink on white paper.

---

## 9. Invelo UI Integration Blueprint (1-to-1 Maxim Factory Scope Alignment)

The **Invelo** interactive prototype patterns are mapped directly onto Maxim Thermal Engineering's radiator & heat-exchanger operations with zero mock agency content:

| Invelo UI Surface | Maxim Thermal Engineering Factory Mapping | Live Data & Action Wiring |
|---|---|---|
| **Floating Icon Capsule Pill Bar** | Dark Navy (`#0F2A4D`) centered pill containing compact icon triggers; active module expands via Framer Motion `layoutId` spring (`stiffness: 400, damping: 30`) into a Thermal Crimson (`#C62828`) pill with live pending badges. | `TopNav.tsx` (Desktop) + horizontal capsule strip & `MobileBottomNav.tsx` (Phone `<= 1023px`) |
| **Overview (`/`): Health Gauge + Next Up + 4 Bento Cards** | Contextual greeting (`Good morning/afternoon, Maxim Team`), period-switchable (`30d \| 6m \| 12m`) Revenue/Cost Spline, live Semicircular **Receivables Health** score (`computeReceivablesHealth`), interactive **Next Up** plant checklist, 2×2 action tiles (`Drawer`, `Khata`, `Inbound ETAs`, `Waiting Approvals`), top Pakistani wholesale dealers leaderboard, and **5-Godam (`G1–G5`) Snapshot Bar**. | `DashboardView.tsx` + `src/engine/analytics.ts` |
| **Approvals (`/approvals`)** | Owner sign-off queue for **Early-Payment Khata Discounts** (`DSC-*`), **Freight/Dispatch Expense Vouchers** (`EXP-*`), **Godam Damage Write-offs** (`WRF-*`), and **Inter-Godam Transfers** (`TRF-*`). Supports `Waiting on you` \| `Decided`, type filters with counts, `+ Submit Request`, and Sonner dark `Undo` toasts. | `ApprovalsView.tsx` + `decideApproval` / `undoApprovalDecision` atomically mutate Cash Expenses, Inventory & Ledgers |
| **Calendar (`/calendar`)** | Monthly interactive grid + `Agenda` switcher consolidating **Invoices due**, **G1–G5 Inbound container ETAs** (`INB-201..203`), **Collections**, and **FBR Tax / Cycle Counts** with Right-Hand Day Inspector (`WhatsApp Remind`, `Receive into Godam`, `Mark Done`, `+ Schedule Event`). | `CalendarView.tsx` + `useErpStore` (`scheduleEvents` + `inboundOrders`) |
| **Invoices (`/invoices`): Invoice Desk Master-Detail** | Top **Total Unpaid** card with 4-segment aging bar (`Settled`, `Current`, `8–15d`, `16d+`), left searchable queue (`All \| Overdue \| Partial \| Paid`), right interactive invoice sheet featuring the **5-step Lifecycle Stepper** (`Created -> Dispatched -> Delivered -> Due -> Paid`), inline `Record Payment`, WhatsApp dispatch, Excel workbook export, and our existing Dual-Unit (`pc/kg`) + Multi-Godam Fallback **New Invoice Builder** + DMS-grade **A4 / 80mm Thermal Receipt Modal**. | `InvoiceView.tsx` + `ReceiptModal.tsx` + `computeInvoiceAgingSummary` |
