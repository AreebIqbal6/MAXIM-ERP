# Contributing to Maxim Thermal Engineering — Radiator Factory ERP

Thank you for contributing. Whether you are a human engineer or pairing with an AI coding agent, please follow this exact setup and quality workflow.

## 1. Install Exact Project Tools & Libraries
```bash
git clone https://github.com/AreebIqbal6/RADIATOR-FACTORY-ERP.git
cd RADIATOR-FACTORY-ERP
npm ci
```
*Note: Always use `npm ci` (never manually replace Phosphor icons, Zustand, Zod, Sonner, ExcelJS, or Tailwind v4).*  
Read `AGENTS.md` and `design.md` before writing code.

## 2. Development & Verification Commands
```bash
npm run dev       # Local Vite dev server
npm run lint      # ESLint security + React rules (0 warnings policy)
npm test          # Vitest domain & backup test suite
npm run build     # Strict tsc --noEmit + Vite PWA build + version.json sync
npm run verify    # Runs lint + test + build together
```

## 3. Release & Version Control Workflow
1. Ensure working tree passes `npm run verify`.
2. Bump version cleanly across `package.json`, `public/version.json`, and `CHANGELOG.md`:
   ```bash
   npm run bump -- patch   # or minor / major
   ```
3. Commit and tag matching the bumped version:
   ```bash
   git add -A
   git commit -m "chore: release vX.Y.Z"
   git tag vX.Y.Z
   git push origin main --tags
   ```
CI (`.github/workflows/ci-security.yml`) automatically verifies tag-to-package alignment, `npm audit`, ESLint, `tsc`, Vitest, and the production build.
