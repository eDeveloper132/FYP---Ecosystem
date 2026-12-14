# PHR 021 — Remediate Deep Audit Findings (PHR 020) & Live MongoDB Verification

- **Date:** 2026-12-14
- **Base Revision:** `b26813a15f1f72c28a381c2d72403ae44c517c36` (`Refactor JWT handling across the application`, with PHR 019 changes in working tree)
- **Environment:** Windows, Node.js `v24.14.0`, npm `11.9.0`, TypeScript `5.9.3`, MongoDB `7.0.24` (via `mongodb-memory-server`)
- **Trigger:** Remediation and verification of all unexecuted/open items identified in [`020-deep-audit-unexecuted-items.md`](020-deep-audit-unexecuted-items.md).

---

## Summary of Changes

### 1. Pruned Unused Legacy Dependencies & Eliminated Production Vulnerabilities (PHR 020 §3)
- Audited every external import across `index.ts`, `config/`, `controllers/`, `helpers/`, `middlewares/`, `models/`, `routes/`, `types/`, `tests/`, and `public/`: confirmed the unified Express 5 + TypeScript + Mongoose platform only imports **7 runtime npm packages** (`bcrypt`, `chalk`, `cookie-parser`, `cors`, `dotenv`, `express`, `mongoose`).
- Removed 40+ unused legacy framework/CLI/build dependencies (`next`, `@angular/*`, `react`, `heroku`, `csurf`, `uuid`, `zod`, `vite`, `eslint`, `tailwindcss`, `laravel-vite-plugin`, `socket.io`, `framer-motion`, etc.) from [`package.json`](../package.json).
- Added `mongodb-memory-server` to `devDependencies` for reproducible live MongoDB integration tests.
- Regenerated [`package-lock.json`](../package-lock.json) cleanly **without `--legacy-peer-deps`** (reduced total installed tree from **2,001** packages to **152** packages).
- Production audit (`npm audit --omit=dev`) dropped from **68 vulnerabilities (1 critical, 23 high, 38 moderate, 6 low)** to **0 vulnerabilities**.
- Configured clean compilation output (`outDir: "./dist"`) in [`tsconfig.json`](../tsconfig.json), updated `start`/`build`/`dev` scripts in [`package.json`](../package.json), and ignored `dist/` and `backups/` in [`.gitignore`](../.gitignore).

### 2. Live MongoDB Integration Test Suite (PHR 020 §1)
- Added [`tests/mongodb.integration.test.ts`](../tests/mongodb.integration.test.ts) and shared HTTP test client [`tests/helpers/http-test-client.ts`](../tests/helpers/http-test-client.ts).
- Connects to `TEST_MONGO_URI` (when supplied in CI) or launches a real local `mongod` (`7.0.24`) via `mongodb-memory-server` and tests against a real Express HTTP listener:
  1. `GET /api/health` reports `database: "connected"`.
  2. `revoked_tokens` collection creation and `expiresAt` TTL index (`expireAfterSeconds: 0`), cross-instance revocation lookup (`verifyAsync` with cleared local cache), and restart hydration (`hydrateRevocations()`).
  3. MedicPOS login, RBAC enforcement on `GET /api/jwt/status` (`403` for Cashier, `200` for Admin reporting `revocationStore: "mongodb+memory"` and `distinctSigningKeys: true`), medicine CRUD (`POST`/`GET /api/pharmacist/medicines`), and durable logout revocation across cache reset.
  4. DB-backed auth & logout/revocation flows across **SaaSify**, **LeaveFlow**, **Procurement**, and **Inventory**.
  5. End-to-end schema migration (`up` -> `status` -> idempotent re-run -> `rollback`), checksummed EJSON backup/restore (`backupDatabase` / `restoreDatabase`), and SHA-256 tamper detection.
  6. Seeder safety & idempotency: verifies all 4 seeders are no-ops under default config (`SEED_DEFAULT_USERS=false`), and idempotently seed accounts with the configured strong `SEED_DEFAULT_PASSWORD` (rejecting `password123`) when explicitly opted in.

### 3. Data Migration, Backup, Restore & Rollback Framework + Runbook (PHR 020 §4)
- Added reversible migration framework and initial migrations:
  - [`migrations/types.ts`](../migrations/types.ts)
  - [`migrations/001-ensure-core-indexes.ts`](../migrations/001-ensure-core-indexes.ts)
  - [`migrations/002-normalize-legacy-collections.ts`](../migrations/002-normalize-legacy-collections.ts)
  - [`migrations/index.ts`](../migrations/index.ts)
  - [`scripts/migrate.ts`](../scripts/migrate.ts) (`npm run migrate:status`, `npm run migrate:up`, `npm run migrate:rollback`)
- Added checksummed EJSON backup/restore CLI:
  - [`scripts/db-backup.ts`](../scripts/db-backup.ts) (`npm run db:backup`, `npm run db:restore`)
- Added operational runbook [`docs/MIGRATION_AND_ROLLBACK.md`](../docs/MIGRATION_AND_ROLLBACK.md) covering legacy database inventory, collection-name mapping, ID/FK mapping, pre-migration backup, staging rehearsal, reconciliation, rollback procedures, and production deployment checklist.

### 4. CI/CD Workflow & Local Docker Runtime (PHR 020 §6)
- Added [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) pinning Node.js 24 with a `mongo:7` service container, running `npm ci`, `npm audit --omit=dev --audit-level=high`, `npm run typecheck`, `npm run build`, and `npm test`.
- Added [`docker-compose.yml`](../docker-compose.yml) providing a health-checked `mongo:7` service and unified app container configuration.

### 5. Removed Predictable Credential Examples from Preserved Docs & Updated Index (PHR 020 §5)
- Replaced all `password123` (and `newSecurePassword123`) examples in:
  - [`docs/medicpos/README.md`](../docs/medicpos/README.md)
  - [`docs/leave/README.md`](../docs/leave/README.md)
  - [`docs/leave/API_DOCUMENTATION.md`](../docs/leave/API_DOCUMENTATION.md)
- Updated [`README.md`](../README.md) and [`PHR/README.md`](README.md) with `020` and `021`.

---

## Verification Evidence (Recorded Commands & Exit Codes)

| # | Command | Exit Code | Result Summary |
|---|---|---|---|
| 1 | `npm install` *(without `--legacy-peer-deps`)* | `0` | Installed 152 packages; generated clean `package-lock.json` and downloaded MongoDB `7.0.24` binary. |
| 2 | `npm ci --dry-run` *(without `--legacy-peer-deps`)* | `0` | Verified lockfile reproducibility without legacy peer flags. |
| 3 | `npm audit --omit=dev` | `0` | **`found 0 vulnerabilities`** (down from 68 vulnerabilities: 1 critical, 23 high, 38 moderate, 6 low). |
| 4 | `npm run typecheck` | `0` | Zero TypeScript errors across `tsconfig.json` (`src`, `migrations/`, `scripts/`) and `tsconfig.test.json` (`tests/`). |
| 5 | `npm run build` | `0` | Clean TypeScript emit into `dist/`. |
| 6 | `npm test` (unit + live MongoDB integration) | `0` | **30 / 30 automated tests passed** across 7 suites (`24` unit/HTTP tests + `6` live MongoDB `7.0.24` integration tests; `0` failed, `0` skipped; duration `7.93s`). |
| 7 | Static grep across `config/`, `controllers/`, `docs/`, `helpers/`, `middlewares/`, `migrations/`, `models/`, `public/`, `routes/`, `scripts/`, `types/` for `password123` | `0` | **0 matches** remaining outside immutable historical PHR records. |

### Remaining Notes
- `npm audit` (including `devDependencies`) reports 3 dev-only advisories under `mongodb-memory-server@^10.3.0` (`mongodb` transitive driver); production runtime dependencies (`npm audit --omit=dev`) have **0 vulnerabilities**. Upgrading `mongodb-memory-server` to `^12.0.0` clears the dev-only advisories when convenient (run `npm install -D mongodb-memory-server@^12.0.0`).
- Historical PHR narratives (`004`, `009`, `012`, `014`, `018`, `020`, baseline snapshots) retain immutable references to what existed historically; all active code, seeders, public frontends, root `README.md`, and `docs/` no longer contain `password123`.
- Before production cutover, execute `npm run db:backup` and `npm run migrate:up` against a staging clone containing production-like legacy data with MongoDB TLS (`tls=true`) and least-privilege credentials configured in `MONGO_URI`.
