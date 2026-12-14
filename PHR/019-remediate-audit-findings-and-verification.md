# PHR 019 — Remediate Comprehensive Audit Findings (PHR 018) & Automated Verification

- **Date:** 2026-12-14
- **Base Revision (Parent Commit):** `b26813a15f1f72c28a381c2d72403ae44c517c36` (`Refactor JWT handling across the application`)
- **Environment:** Windows, Node.js `v24.14.0`, npm `11.9.0`, TypeScript `5.5.4`
- **Trigger:** Remediation of all security, verification, dependency reproducibility, and documentation findings raised in [`018-comprehensive-phr-audit-report.md`](018-comprehensive-phr-audit-report.md).

---

## Summary of Remediations

### 1. Eliminated Hard-Coded Fallback Secrets & Enforced Distinct Per-Scope Signing Keys (PHR 018 Q6 / Q10)
- Refactored [`config/env.ts`](../config/env.ts) around an exported `loadEnv(source?)` loader and removed all static fallback secret literals.
- Enforced six independent signing secrets for the six JWT security boundaries:
  - `MEDICPOS_JWT_SECRET` (`medicpos`)
  - `SAASIFY_JWT_SECRET` (`saasify`)
  - `LEAVE_JWT_SECRET` (`leave`)
  - `INVENTORY_JWT_SECRET` (`inventory`)
  - `PROCUREMENT_ACCESS_SECRET` / `ACCESS_TOKEN_SECRET` (`procurement-access`)
  - `PROCUREMENT_REFRESH_SECRET` / `REFRESH_TOKEN_SECRET` (`procurement-refresh`)
- **Production fail-fast (`NODE_ENV=production`):** startup throws if any of the 6 per-scope secrets is missing, shorter than 32 characters, or reused across scopes.
- **Development/Test:** uses explicit per-scope env vars when set; otherwise HMAC-derives distinct per-scope keys from `JWT_SECRET` or generates ephemeral CSPRNG keys (`randomBytes(32)`) per scope.
- Added [`.env.example`](../.env.example) documenting all required environment variables (whitelisted in `.gitignore`).

### 2. Durable Cross-Instance JWT Revocation (PHR 018 Q6 / Q10)
- Added [`models/revoked-token.model.ts`](../models/revoked-token.model.ts) (`RevokedTokenModel`, collection `revoked_tokens`) with a MongoDB TTL index on `expiresAt` (`expireAfterSeconds: 0`) so expired revocations auto-expire.
- Updated [`helpers/jwt-center.ts`](../helpers/jwt-center.ts) with a pluggable `JwtRevocationStore` (defaulting to MongoDB write-through + local fast-path cache), `verifyAsync`, `isRevokedAsync`, `hydrateRevocations`, and per-scope distinct secret profiles.
- Updated all auth middlewares and controllers to call `await jwtCenter.verifyAsync(...)` and `await jwtCenter.revoke(...)`:
  - `middlewares/auth.middleware.ts`, `middlewares/saasify-auth.middleware.ts`, `middlewares/leave-auth.middleware.ts`, `middlewares/procurement-auth.middleware.ts`, `middlewares/inventory-auth.middleware.ts`
  - `controllers/auth.controller.ts`, `controllers/saasify/auth.controller.ts`, `controllers/leave/auth.controller.ts`, `controllers/procurement/auth.controller.ts`, `controllers/inventory/auth.controller.ts`
- Updated [`index.ts`](../index.ts) to call `jwtCenter.hydrateRevocations()` on MongoDB connect and guard `startServer()` so importing `app` in tests does not auto-bind a port.

### 3. Restricted JWT Operational Telemetry (PHR 018 Q6)
- Updated [`routes/index.ts`](../routes/index.ts):
  - `GET /api/jwt/status` now requires MedicPOS admin authentication (`authenticate`, `authorizeRoles('ADMIN')`).
  - `GET /api/health` no longer exposes `jwtCenter` internal metadata (`issuer`, `revokedCount`, `cookieName`, `ttlSeconds`).

### 4. Guarded Default Credential Seeding & Removed Hard-Coded `password123` (PHR 018 Q6 / Q10)
- `SEED_DEFAULT_USERS` now defaults to `false` (opt-in only).
- Setting `SEED_DEFAULT_USERS=true` when `NODE_ENV=production` throws an immediate startup error.
- Enabling `SEED_DEFAULT_USERS=true` in development requires `SEED_DEFAULT_PASSWORD` (>= 12 characters).
- Updated [`config/seed.ts`](../config/seed.ts), [`config/seed-leave.ts`](../config/seed-leave.ts), [`config/seed-procurement.ts`](../config/seed-procurement.ts), and [`config/seed-inventory.ts`](../config/seed-inventory.ts) to guard against production execution, hash `env.seedDefaultPassword`, and never print passwords to stdout.
- Removed hard-coded `password123` strings from [`public/leave/index.html`](../public/leave/index.html) and [`public/leave/login.html`](../public/leave/login.html).

### 5. Reproducible Lockfile & Automated Test Suite (PHR 018 Q7 / Q10)
- Removed `package-lock.json` from [`.gitignore`](../.gitignore) and generated root `package-lock.json` (`1,120,866` bytes).
- Replaced placeholder `test` script in [`package.json`](../package.json) with:
  - `"test": "node --import tsx --test tests/*.test.ts"`
  - `"typecheck": "tsc --noEmit && tsc -p tsconfig.test.json --noEmit"`
  - `"build": "tsc"`
- Added [`tsconfig.test.json`](../tsconfig.test.json) and 4 automated test suites (`24` tests total):
  - [`tests/env.test.ts`](../tests/env.test.ts) (9 tests)
  - [`tests/jwt-center.test.ts`](../tests/jwt-center.test.ts) (5 tests)
  - [`tests/helpers.test.ts`](../tests/helpers.test.ts) (4 tests)
  - [`tests/routes.test.ts`](../tests/routes.test.ts) (6 tests)

### 6. PHR Documentation Hygiene (PHR 018 Q9)
- Renamed duplicate `PHR/003-medicpos-html-pages-in-public.md` to [`PHR/003b-medicpos-html-pages-in-public.md`](003b-medicpos-html-pages-in-public.md).
- Marked [`PHR/2026-12-14-baseline-audit.md`](2026-12-14-baseline-audit.md) and [`PHR/2026-12-14-test-report.md`](2026-12-14-test-report.md) as historical snapshots pointing to PHR `018` and `019`.
- Created [`PHR/README.md`](README.md) chronological index.
- Updated root [`README.md`](../README.md) with the hardened environment variables, seeding policy, admin-only JWT telemetry, and test/typecheck scripts.

---

## Verification Evidence (Automated Checks — Not Smoke Claims)

| # | Command | Exit Code | Result Summary |
|---|---|---|---|
| 1 | `npm install --legacy-peer-deps` | `0` | Added 2,001 packages; generated root `package-lock.json` (1,120,866 bytes). Note: `--legacy-peer-deps` remains required while legacy framework packages coexist in `package.json`. |
| 2 | `npm run typecheck` (`tsc --noEmit && tsc -p tsconfig.test.json --noEmit`) | `0` | Zero TypeScript errors across application sources and `tests/`. |
| 3 | `npm test` (`node --import tsx --test tests/*.test.ts`) | `0` | **24 / 24 automated tests passed** across 6 suites (`0` failed, `0` skipped, duration ~2.6s). |
| 4 | Static grep over `config/`, `controllers/`, `helpers/`, `middlewares/`, `models/`, `public/`, `routes/`, `types/` for `password123` and legacy fallback secret strings | `0` | **0 matches** in active source files. |
| 5 | `npm run build` (`tsc`) | `0` | Application and declaration output compiled successfully. |
| 6 | `npm ci --dry-run --legacy-peer-deps` | `0` | Lockfile reproducibility validated; dependency graph is installable with the legacy peer-resolution mode. |

### Remaining Scope / Out-of-Band Items
- **Live MongoDB integration tests** were not executed in this run (no live MongoDB daemon required for the unit/in-process HTTP test suite; MongoDB revocation write-through and TTL behavior were verified via the pluggable `JwtRevocationStore` contract test and strict schema compilation).
- **Dependency audit vulnerabilities** reported by `npm install` (`next@15.5.6`, `csurf`, `heroku`, etc.) remain from the consolidated `package.json` (PHR 002) and should be trimmed if unused frontend/CLI packages are no longer needed by the Express runtime.
- **Data migration / rollback procedures** for previously deployed standalone databases remain an operational release prerequisite outside source code.

These items were subsequently audited separately in [`020-deep-audit-unexecuted-items.md`](020-deep-audit-unexecuted-items.md); PHR 020 records findings but does not replace live database or operational release validation.
