# GitHub Copilot Instructions — Maxim Thermal Engineering ERP

Follow `AGENTS.md` and `design.md` in full for every change in this repository.

1. Run `npm ci` before working and use only the locked stack (`@phosphor-icons/react`, `zustand` + `idb-keyval`, `zod`, `gsap`, `sonner`, `exceljs`, `jspdf`, `qrcode.react`, `number-to-words`, `@supabase/supabase-js`).
2. Keep pure domain logic in `src/engine/`, Zod schemas in `src/schemas/`, and heavy exporters lazy-loaded.
3. Preserve Phone (`390px`) + PC (`1440px`) responsive parity, Maxim transparent logo cutouts, and zero dead UI buttons.
4. Run `npm run verify` (ESLint, Vitest, strict TypeScript, Vite PWA build) and verify 0 errors/warnings before completing any PR.
