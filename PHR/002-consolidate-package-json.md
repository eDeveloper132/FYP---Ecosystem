# PHR 002 — Consolidate All Node Subproject Packages into Root `package.json`

- **Date & Time:** 2026-12-14 01:08 (+05:00)
- **Request:** Remove `package.json` and separate-project Node files from subprojects (keeping base `package.json`) and merge all project packages into the root `package.json`.

## Decisions Confirmed with User

After auditing all 6 projects and flagging compatibility risks (ESM vs CommonJS, Angular 17 vs Next.js 15 peer conflicts, Express 4/5 & Mongoose 6/8/9 major version differences, and non-Node manifests), the user selected:
1. Force-merge all 5 Node subproject packages into root `package.json` and delete all subproject `package.json` files.
2. Remove nested `package-lock.json` files and nested `node_modules` directories.

## Work Completed

### 1. Merged Packages into Root `package.json`
Combined all unique packages from the root and 5 Node subprojects (`employee-leave-management-api`, `MedicPOS/frontend`, `Procurement-System-ServerSide`, `SaaSify-Dashboard-Subscription-Management/backend`, `SaaSify-Dashboard-Subscription-Management/frontend`) into `e:\Ecosystem - FYP\package.json`:
- **Dependencies (39 total):** Kept root versions where overlapping (`bcrypt ^6.0.0`, `cookie-parser ^1.4.7`, `cors ^2.8.6`, `dotenv ^18.0.10`, `express ^5.3.0`, `mongoose ^9.13.4`) and newest versions for subproject overlaps (`jsonwebtoken ^9.0.2`), plus all unique packages from Angular (`@angular/*`, `@zxing/library`, `bootstrap`, `rxjs`, `tslib`, `zone.js`), Procurement (`date-fns`, `heroku`, `uuid`), SaaSify backend (`bcryptjs`, `csurf`, `express-rate-limit`, `helmet`, `http-errors`, `zod`), and SaaSify frontend (`class-variance-authority`, `clsx`, `framer-motion`, `lucide-react`, `next`, `react`, `react-dom`, `tailwind-merge`).
- **DevDependencies (32 total):** Kept root `@types/*` versions and newest overlapping tool versions (`@types/node ^20.14.12`, `eslint ^9`, `tailwindcss ^4.0.0`, `typescript ^5.5.4`), plus all unique dev tools from Laravel Vite, Angular CLI/ESLint, Procurement (`nodemon`), SaaSify backend (`tsx`, `@types/bcryptjs`, `@types/jsonwebtoken`), and SaaSify frontend (`@eslint/eslintrc`, `@tailwindcss/postcss`, `@types/react`, `@types/react-dom`, `eslint-config-next`, `tw-animate-css`).

### 2. Removed Separate-Project Node Files & Directories
- **Removed `package.json` (5 files):**
  - `employee-leave-management-api/package.json`
  - `MedicPOS/frontend/package.json`
  - `Procurement-System-ServerSide/package.json`
  - `SaaSify-Dashboard-Subscription-Management/backend/package.json`
  - `SaaSify-Dashboard-Subscription-Management/frontend/package.json`
- **Removed `package-lock.json` (4 files):**
  - `MedicPOS/frontend/package-lock.json`
  - `Procurement-System-ServerSide/package-lock.json`
  - `SaaSify-Dashboard-Subscription-Management/backend/package-lock.json`
  - `SaaSify-Dashboard-Subscription-Management/frontend/package-lock.json`
- **Removed nested `node_modules` (1 directory):**
  - `SaaSify-Dashboard-Subscription-Management/backend/node_modules`

### 3. Untouched Non-Node Manifests
Non-JavaScript dependency manifests remain intact since they cannot be managed by `package.json`:
- `employee-leave-management-api/composer.json` & `composer.lock` (PHP/Laravel)
- `Inventory_management_system/requirements.txt` (Python/Django)
- `MedicPOS/pom.xml` (Java/Spring Boot)

## Files Created / Modified / Removed

- **Modified:** `package.json`
- **Created:** `PHR/002-consolidate-package-json.md`
- **Removed:** 5 nested `package.json` files, 4 nested `package-lock.json` files, and `SaaSify-Dashboard-Subscription-Management/backend/node_modules`

## Verification & Notes

- Parsed root `package.json` with `ConvertFrom-Json`: confirmed valid JSON with **39 `dependencies`** and **32 `devDependencies`**.
- Verified only root `package.json` and root `package-lock.json` remain across the ecosystem (no nested `package.json`, `package-lock.json`, or `node_modules`).
- **Next step for user:** Run `npm install --legacy-peer-deps` in the root directory to install the merged dependencies (the `--legacy-peer-deps` flag is needed because `@angular/compiler-cli@17` / `@angular-eslint/*@17` expect `typescript ~5.2` and `eslint ^8`, while Next.js 15 / SaaSify use `typescript ^5.5.4` and `eslint ^9`).
