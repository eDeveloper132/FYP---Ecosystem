# PHR 020 - Deep Audit of Previously Unexecuted Items

- **Date:** 2026-12-14
- **Scope:** PHR 018/Q10 and PHR 019 remaining scope
- **Audit mode:** Static and local runtime verification
- **Source changes:** None

## Executive Summary

The previously unexecuted items were audited without installing MongoDB or changing application dependencies.

| Area | Result |
|---|---|
| Live MongoDB | Not available in this environment |
| Runtime startup / health | Verified against port `3019` with MongoDB disconnected |
| Production dependency audit | 68 vulnerabilities: 1 critical, 23 high, 38 moderate, 6 low |
| Migration / rollback evidence | No migration scripts, backup, restore, or rollback artifacts found |
| CI workflow | No repository workflow `.yml` or `.yaml` files found |
| Credential documentation | 25 historical/example `password123` occurrences remain across 10 files |

## 1. Live MongoDB Integration

Checks found no local MongoDB service, executable, or Docker runtime available:

- TCP connection to `127.0.0.1:27017` failed
- MongoDB connection startup returned `ECONNREFUSED`
- The server continued running and exposed liveness endpoints without a database

This means the following remain unverified:

- MongoDB connection with application credentials and TLS
- `revoked_tokens` collection creation
- `expiresAt` TTL index behavior
- Revocation hydration across process restarts
- Revocation write-through across two server instances
- Seeder behavior against a real database
- Database-backed CRUD flows for all five modules

The existing in-process tests verify the revocation-store contract and 24 application tests pass, but they do not substitute for live MongoDB integration.

## 2. Runtime Verification

The application was started locally with:

- `NODE_ENV=development`
- `PORT=3019`
- `SEED_DEFAULT_USERS=false`

Runtime results:

- `GET /health` returned `200` with `{"ok":true}`
- `GET /api/health` returned `200` and reported `database: "disconnected"`
- `GET /api/jwt/status` returned `401` without authentication

This verifies process startup and the unauthenticated telemetry guard in the unavailable-database state.

## 3. Dependency Vulnerability Audit

`npm audit --omit=dev --json` reported:

- 1,015 production dependencies
- 68 vulnerable findings
- 1 critical
- 23 high
- 38 moderate
- 6 low

Directly relevant direct dependencies include:

| Package | Installed/Declared | Audit result |
|---|---|---|
| `next` | `15.5.6` | Critical; fixed by `15.5.29` according to npm audit |
| `csurf` | `^1.11.0` | Low; npm audit recommends `1.2.2` but this is a downgrade-shaped package recommendation and requires API assessment |
| `heroku` | `^7.66.0` | High; many transitive advisories; fixed recommendation is major upgrade to `11.15.0` |
| Angular packages | `^17.0.0` | Moderate/high direct findings; fixes involve major upgrades |
| `uuid` | `^8.3.2` | Moderate; fixed by `14.0.3` according to npm audit |
| `zod` | `^3.23.8` | High; fixed by `4.6.7` according to npm audit |

The consolidated root manifest includes a large set of likely legacy build/UI/CLI packages that are not evidenced in application TypeScript or HTML imports. The package list should be split or trimmed before a security-close claim, especially `heroku`, frontend framework packages, and build-tool dependencies.

## 4. Data Migration and Rollback

No migration or rollback artifacts were found:

- No migration directories
- No SQL/Mongo dump or backup files
- No database restore scripts
- No Docker Compose deployment configuration
- No migration CLI scripts in `package.json`
- No CI workflow files

The four seeders are development-only idempotency helpers, not data migration procedures. They create demo/sample records and do not describe or transform records from standalone legacy databases.

Therefore, the following operational controls remain unproved:

- Legacy database inventory
- Collection-name mapping
- Record ID and foreign-key mapping
- Data validation and reconciliation
- Backup before migration
- Dry-run or staging migration
- Rollback procedure
- Deployment checklist

## 5. Documentation and Historical Credential Examples

A repository-wide search found `25` occurrences of `password123` across 10 files.

The active root seeders no longer contain this value, and the public LeaveFlow login pages were cleaned. However, preserved documentation and historical PHR text still contain predictable credential examples:

- `docs/medicpos/README.md`
- `docs/leave/README.md`
- `docs/leave/API_DOCUMENTATION.md`
- Historical PHR records `004`, `009`, `012`, `014`, `018`, and baseline records

These documentation examples should not be presented as current credentials. They should be removed or clearly marked as historical, with placeholders or environment-configured values used instead.

## 6. CI and Reproducibility

The lockfile and automated test/typecheck scripts are present and `npm ci --dry-run --legacy-peer-deps` passed.

No CI workflow was found. Without CI, lockfile reproducibility and test/build success are not automatically enforced on commits or pull requests. A CI workflow should pin Node/npm versions, run `npm ci --legacy-peer-deps`, `npm run typecheck`, `npm test`, and `npm run build`, and reject known dependency findings according to an agreed policy.

## Findings and Priority

### High

1. No live MongoDB evidence: revocation TTL, restart hydration, and database-backed flows are unverified.
2. No data migration or rollback procedure: standalone legacy databases cannot be confidently migrated or restored.
3. The dependency graph contains 68 audit findings, including 1 critical and 23 high findings.

### Medium

4. Root `package.json` mixes Express runtime dependencies with frontend/build/CLI packages, preserving a large vulnerable dependency surface.
5. No CI workflow enforces build, typecheck, test, or dependency policy.
6. Preserved module documentation continues to publish known credential examples.

## Unresolved Exit Criteria

This audit does not claim release readiness until:

- A live MongoDB instance is available and integration tests pass
- TTL revocation behavior and cross-instance hydration are demonstrated
- Seeded and real data flows are validated
- Legacy database migration and rollback artifacts are produced and rehearsal-tested
- Dependency cleanup/upgrade work is completed and re-audited
- CI automation is added
- Credential examples are removed or explicitly historical
