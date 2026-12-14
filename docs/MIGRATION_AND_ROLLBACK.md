# Data Migration, Backup & Rollback Runbook

This runbook documents the operational controls required to migrate standalone legacy databases into the unified FYP Ecosystem MongoDB database, validate data integrity, and execute deterministic rollbacks.

---

## 1. Legacy Database Inventory & Target Collection Mapping

| Legacy Application | Original Database Engine | Target Unified MongoDB Collections |
|---|---|---|
| **MedicPOS** | MySQL / Spring Boot JPA | `users`, `medicines`, `batches`, `bills`, `returns`, `auditlogs` |
| **SaaSify** | MongoDB | `saasify_users` |
| **Employee Leave (LeaveFlow)** | MySQL / Laravel Eloquent | `leave_users`, `leave_types`, `leave_requests` |
| **Procurement System** | MongoDB | `procurement_users`, `procurement_employees`, `procurement_items`, `procurement_item_requests`, `procurement_purchased_items` |
| **Inventory Management** | SQLite / PostgreSQL (Django ORM) | `inventory_auth_users`, `inventory_businesses`, `inventory_categories`, `inventory_items`, `inventory_stocks`, `inventory_suppliers`, `inventory_transactions` |
| **Ecosystem Security & Ops** | Unified MongoDB | `revoked_tokens` (TTL index on `expiresAt`), `schema_migrations` |

---

## 2. Record ID & Foreign-Key Mapping Strategy

1. **SQL integer PKs (`MedicPOS`, `LeaveFlow`, `Inventory`) -> MongoDB `ObjectId`:**
   - Export legacy SQL tables to JSON/CSV and stage them into temporary `legacy_*` collections (or transform via ETL) while preserving the original primary key in `_legacySourceId`.
   - Maintain an in-memory or staged lookup map `{ legacyTable: { oldId -> newObjectId } }` before inserting child records (e.g., `batches.medicine`, `leave_requests.user_id`, `inventory_items.category`, `inventory_stocks.item`).
2. **Legacy MongoDB collections (`SaaSify`, `Procurement`):**
   - Preserve existing `ObjectId` values or stage under `legacy_*` collections so [`migrations/002-normalize-legacy-collections.ts`](../migrations/002-normalize-legacy-collections.ts) tags every migrated document with `_migratedFrom`, `_legacySourceId`, and `_migratedAt` for idempotency and targeted rollback.
3. **Password hashes:**
   - Legacy bcrypt hashes (`$2a$` / `$2b$` / `$2y$`) are compatible after normalizing `$2y$` -> `$2b$`. Never reset accounts to predictable default passwords; force password rotation for any legacy accounts using weak/demo credentials.

---

## 3. Pre-Migration Backup & Integrity Verification

Always create a checksummed EJSON snapshot before running any migration against staging or production:

```bash
npm run db:backup -- backups/pre-migration-YYYYMMDD-HHMM
```

This writes:
- `<collection>.ejson.json` (lossless MongoDB Extended JSON preserving `ObjectId`, `Date`, etc.)
- `manifest.json` containing per-collection document counts and SHA-256 checksums.

---

## 4. Dry-Run / Staging Rehearsal & Migration Execution

1. **Inspect migration status:**
   ```bash
   npm run migrate:status
   ```
2. **Rehearse on a staging clone first** (pointed at a staging `MONGO_URI`):
   ```bash
   npm run db:backup -- backups/staging-before
   npm run migrate:up
   npm run migrate:status
   ```
3. **Reconcile counts and indexes:**
   - Verify `revoked_tokens` has the unique `tokenKey` index and TTL index (`expiresAt`, `expireAfterSeconds: 0`).
   - Compare source vs. target document counts for each migrated collection.
   - Run the automated test suite (`npm test`) and verify `/api/health` reports `database: "connected"`.

---

## 5. Rollback Procedure

### Option A — Roll back the last migration step(s)
Reverses the `down()` handler of the most recently applied migration(s) in `schema_migrations`:
```bash
npm run migrate:rollback
# Or roll back multiple steps:
npx tsx scripts/migrate.ts rollback --steps 2
```

### Option B — Full Point-in-Time Snapshot Restore
Validates all SHA-256 checksums in `manifest.json` before dropping and restoring collections, then reconciles restored document counts:
```bash
npm run db:restore -- backups/pre-migration-YYYYMMDD-HHMM --drop
```

---

## 6. Production Deployment Checklist

- [ ] `NODE_ENV=production` configured; all 6 distinct per-scope JWT secrets provisioned (>= 32 chars each, stored in secret manager).
- [ ] `SEED_DEFAULT_USERS` unset or `false` (startup fails fast if enabled in production).
- [ ] MongoDB TLS (`tls=true`) and least-privilege application credentials enabled in `MONGO_URI`.
- [ ] Pre-deployment snapshot taken via `npm run db:backup` and stored off-host.
- [ ] `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and `npm audit --omit=dev --audit-level=high` all exit `0`.
- [ ] `npm run migrate:up` executed and verified with `npm run migrate:status`.
- [ ] Post-deploy checks: `GET /health` returns `200`, `GET /api/health` returns `database: "connected"`, `GET /api/jwt/status` returns `401` unauthenticated and `200` with an Admin token.
