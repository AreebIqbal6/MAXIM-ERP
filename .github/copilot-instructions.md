Always read `AGENTS.md` before proposing changes in **UMAIR-AUTOS-ERP**:
- Use English-only copy for **Umair Autos (Karachi)** (`G1–G5` Karachi godams only), Charcoal `#181b20` + Gold `#9a6d16` palette tokens, and official assets in `public/brand/umair-autos-*.png`.
- Keep business math pure inside `src/engine/`, validate all inputs with `zod`, use `getKarachiTodayIso()` for dates, sanitize spreadsheet cells via `src/utils/exportSafe.ts`, and preserve Hono/Drizzle `FOR UPDATE` + RBAC checks.
- Always pass `npm run verify` (`eslint .`, `vitest run`, `tsc --noEmit`, `vite build`) before concluding.
