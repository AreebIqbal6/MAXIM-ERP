# Engineering & Learning Journal (`journal.md`)

## Why This Architecture Was Chosen
1. **UI Shell & Motion (`Cadra` Design System + GSAP `slidePill`):**
   - Adopted the exact clipped pill-tab architecture (`src/ui.ts` `slidePill`) using `clip-path: inset(...)` with asymmetric easing (`0.36s power3.out` leading edge, `0.55s power3.inOut` trailing edge) so tab transitions feel instantaneous and liquid without layout thrashing.
   - Light/Dark theme persistence is injected inline in `index.html` prior to CSS mount to completely eliminate light-mode flash (FOUC).

2. **Pure Engine Separation (`src/engine/`):**
   - Financial and inventory math (moving weighted average cost, dual `pc`/`kg` line calculations, multi-godam `G1–G5` fallback planning, auto-ledger aggregation, and forecasting) lives in pure TypeScript modules decoupled from React UI.
   - Every mutating action passes through `zod` schemas in `src/schemas/erpSchemas.ts` before updating Zustand state, blocking negative quantities, division-by-zero, same-godam transfers, and malformed numbers.

3. **Multi-Godam (`G1–G5`) Fallback Logic:**
   - When invoicing from a selected Godam (e.g. `G1`), `planGodamFulfillment()` verifies available stock. If `G1` is short, it automatically calculates split fulfillment across `G2–G5` and snapshots the weighted average cost per line so profit analysis stays exact.

4. **Security & Production Hardening:**
   - `vite.config.ts` disables production source maps (`sourcemap: false`).
   - `vercel.json` enforces strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`, and `Permissions-Policy`.
   - `eslint.config.js` explicitly blocks `eval`, `new Function`, `any`, and `dangerouslySetInnerHTML`.
   - `supabase/migrations/001_schema.sql` ships ready-to-deploy PostgreSQL tables with strict `CHECK` constraints and Row-Level Security (`RLS`) enabled on every table.
