# Collaborator & AI Agent Operating Contract — Maxim Thermal Engineering ERP

Every developer and AI coding agent (Claude Code, Cursor, Antigravity, Copilot, Codex, Windsurf) working on this repository **MUST** follow these mandatory rules before reading or modifying code.

---

## 1. Mandatory Pre-Flight Environment Setup

Before proposing changes or editing any file, run:

```bash
npm ci
```

### Approved & Locked Technology Stack (Do Not Substitute)
| Layer | Required Package / Tool | Strictly Forbidden Substitutions |
|---|---|---|
| Framework | React 19 + TypeScript (`~6.0.2`, strict mode) + Vite 8 | Next.js migration, untyped JS, `any` |
| Styling | Tailwind CSS v4 + CSS custom properties in `src/index.css` | Inline style spam, CSS-in-JS, MUI, AntD |
| Icons | `@phosphor-icons/react` | Mixing Lucide / Heroicons / Emoji icons |
| State & Persistence | `zustand` + `idb-keyval` (`zustandIdbStorage`) | Direct `localStorage` for large ERP arrays |
| Schema Validation | `zod` (`src/schemas/erpSchemas.ts`) | Unvalidated inputs or ad-hoc type casts |
| Motion | `gsap` (`src/ui.ts`) + targeted CSS `transform`/`opacity` | `transition: all`, bouncy linear easing |
| Notifications | `sonner` | Hand-rolled toast DOM elements |
| Invoices & Exports | `qrcode.react`, `number-to-words`, `jspdf`, `html-to-image`, `exceljs` | SheetJS `xlsx` |
| Cloud & Auth | `@supabase/supabase-js` + ACID Postgres RPCs (`supabase/migrations/`) | Client-side stock math bypassing locks |
| Testing & Lint | `vitest`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react` | Disabling lint rules or skipping tests |

---

## 2. Design System & Anti-Slop Enforcement (`design.md`)

1. **Brand Integrity:** Built exclusively for **Maxim Thermal Engineering**. Never leave generic placeholder copy, third-party names, or white-box logo stickers. Use `/brand/maxim-logo-cutout.png` on light surfaces and `/brand/maxim-logo-dark.png` on dark surfaces.
2. **Palette Tokens Only:** Use `--brand-crimson` (`#c62828`), `--brand-navy` (`#0f2a4d`), `--bg-canvas` (`#f3f4f6`), `--bg-surface` (`#ffffff`), and semantic `--accent-emerald` / `--accent-amber`. Never use neon gradients, floating glow blobs, or `transition: all`.
3. **Typography:** `Nunito Sans` + `Inter` with `.tabular-nums` on all prices, weights, quantities, and invoice IDs. Keep crisp button scale feedback (`btn-press` `scale(0.97)`).
4. **Zero Dead or Fake UI:** Every visible button, icon, tab, and link must trigger a real route, modal, download, WhatsApp URL, or Zod-validated store mutation. Never ship fake toast-only buttons.
5. **Phone + PC Responsive Guarantee:** Every table view must provide a mobile card fallback (`md:hidden`) and work cleanly at `390×844` with zero horizontal overflow alongside desktop `1440×900`.

---

## 3. Codebase Seam & Architecture Rules

* **`src/engine/`**: Pure, deterministic TypeScript business math (costing, G1–G5 fulfillment, ledgers, analytics). **Zero React or DOM imports allowed.** Every new domain rule requires Vitest coverage in `src/engine/erpEngine.test.ts`.
* **`src/schemas/`**: Zod validation is the single source of truth for all inputs and types.
* **`src/store/useErpStore.ts`**: Atomic UI mutations must validate via Zod, queue offline cloud sync via `safeSync.ts`, and trigger rolling IndexedDB snapshots via `autoBackup.ts`.
* **`src/utils/`**: Heavy libraries (`jspdf`, `html-to-image`, `exceljs`) MUST remain dynamically imported (`import(...)`) so initial phone load stays fast.
* **`supabase/migrations/`**: Multi-user Postgres writes must use `SECURITY DEFINER` row-locking RPCs (`SELECT ... FOR UPDATE`) and enforce RLS on every table.

---

## 4. Security Fortress Rules

* Never use `eval()`, `new Function()`, `dangerouslySetInnerHTML`, or `any` (enforced by `eslint.config.js`).
* Never ship `VITE_` API secrets or disable `build.sourcemap: false` in `vite.config.ts`.
* Always sanitize SQL backup strings and include `rel="noopener noreferrer"` on external `target="_blank"` links (`wa.me`, etc.).
* Never weaken CSP, HSTS, or `X-Frame-Options` headers in `vercel.json`.

---

## 5. Mandatory Verification & Version Control Workflow

Before committing or declaring any task complete:

1. Run the full verification gate and confirm **0 errors, 0 ESLint warnings, 100% passing tests**:
   ```bash
   npm run verify
   ```
2. For any visual or layout change, verify live preview in Chromium across **Desktop (`1440×900`)** and **Mobile (`390×844`)** (Light & Dark themes, `0` console errors, `0` failed requests).
3. When cutting a release, use the synced version bumper before creating git tags:
   ```bash
   npm run bump         # patch (or: npm run bump -- minor / major)
   git add -A && git commit -m "chore: release vX.Y.Z"
   git tag vX.Y.Z && git push origin main --tags
   ```
   CI will block tag pushes whose `package.json` version does not match the `vX.Y.Z` tag.
