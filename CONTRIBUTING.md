# Contributing to Umair Autos ERP (Karachi)

Follow this setup and verification workflow before opening a pull request or pushing to `main`.

## 1. Local Setup

```bash
git clone https://github.com/AreebIqbal6/UMAIR-AUTOS-ERP.git
cd UMAIR-AUTOS-ERP
npm ci
```

Review `AGENTS.md` for architecture boundaries, Karachi-only brand conventions, and security rules.

## 2. Development & Quality Gates

```bash
npm run dev      # Local Vite development server
npm run lint     # ESLint security + React rules (0 warnings)
npm test         # Vitest domain, security & sync test suite
npm run build    # tsc --noEmit + Vite PWA production build + version.json sync
npm run verify   # Runs lint + test + build together
```

## 3. Releases

```bash
npm run bump -- patch   # Synchronizes package.json, public/version.json & CHANGELOG.md
git add -A
git commit -m "chore: release vX.Y.Z"
git tag vX.Y.Z
git push origin main --tags
```
