# Collaborator & AI Agent Operating Contract — Umair Autos ERP (Karachi)

All engineers and AI coding agents working on **UMAIR-AUTOS-ERP** must follow this contract before modifying code.

---

## 1. Pre-Flight & Verification Commands

```bash
npm ci
npm run verify   # ESLint (0 warnings) + Vitest + tsc --noEmit + Vite PWA build
```

### Approved & Locked Technology Stack
| Layer | Stack | Forbidden Substitutions |
|---|---|---|
| Frontend | React 19 + TypeScript (`~6.0.2`, strict) + Vite 8 | Inline CSS-in-JS, untyped `any` |
| Styling & Icons | Tailwind CSS v4 tokens (`src/index.css`) + `@phosphor-icons/react` | Mixing Lucide/Heroicons/emojis, purple-indigo AI gradients |
| Animations | Native CSS `clip-path` transitions (`src/utils/pillMotion.ts`) & targeted CSS transforms | Heavy animation runtimes (e.g. GSAP) or `transition: all` |
| State & Offline Sync | `zustand` (`src/store/`) + `idb-keyval` + `src/utils/safeSync.ts` | Direct `localStorage` for ERP ledgers/invoices |
| Validation & Schema | `zod` (`src/schemas/erpSchemas.ts`) | Unvalidated API/restore payloads |
| Database & Auth | `@neondatabase/serverless` / PostgreSQL + `drizzle-orm` + `hono` + `better-auth` | Client-side stock checks bypassing Postgres locks |

---

## 2. Brand & Domain Rules (`Umair Autos · Karachi Only`)

1. **Single-City Karachi Scope:** All godams (`G1–G5`), customers, suppliers, and receipts belong strictly to **Umair Autos (Karachi)** — Madina Plaza, Shop # G-11, M.A. Jinnah Road, Near Saeed Manzil, Karachi. Zero out-of-city branches or Urdu UI text.
2. **Visual Identity:** Obsidian Charcoal (`#181b20`), Burnished Gold (`#9a6d16` / `#b8892d`), and Crisp White (`#ffffff`) using official assets under `public/brand/umair-autos-*.png`.
3. **Printed Bill Confidentiality:** Customer-facing A4 and 80mm bills **never** display internal godam codes (`G1–G5`) or overall running Khata dues.
4. **Asia/Karachi Dates:** Always use `getKarachiTodayIso()` from `src/utils/date.ts` rather than `new Date().toISOString().slice(0, 10)`.

---

## 3. Architecture Seams & Security Rules

- **`src/engine/`**: Pure TypeScript business math with zero React/DOM imports and unit test coverage in `src/engine/erpEngine.test.ts`.
- **`src/server/`**: Every `/api/erp/*` endpoint requires authenticated operator session, validates inputs via Zod, redacts cost/margin fields for clerk/keeper roles, and sanitizes export cells via `src/utils/exportSafe.ts`.
- Never use `eval()`, `new Function()`, `dangerouslySetInnerHTML`, `any`, or weaken `vercel.json` security headers (SHA-256 CSP, HSTS, `X-Frame-Options: DENY`).
