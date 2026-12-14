# Project History Records (`PHR/`) Index

Chronological index of all engineering milestones, historical snapshots, audits, and verification records for the FYP Ecosystem repository.

> **Current Status:** See [`018-comprehensive-phr-audit-report.md`](018-comprehensive-phr-audit-report.md), [`019-remediate-audit-findings-and-verification.md`](019-remediate-audit-findings-and-verification.md), [`020-deep-audit-unexecuted-items.md`](020-deep-audit-unexecuted-items.md), and [`021-remediate-deep-audit-and-mongodb-verification.md`](021-remediate-deep-audit-and-mongodb-verification.md) for current audit findings and full verification evidence.

## Chronological Record List

| ID | Record | Type | Summary |
|---|---|---|---|
| Baseline | [`2026-12-14-baseline-audit.md`](2026-12-14-baseline-audit.md) | Historical Snapshot | Pre-consolidation workspace baseline audit across the original 5 separate applications. |
| Baseline | [`2026-12-14-test-report.md`](2026-12-14-test-report.md) | Historical Snapshot | Pre-consolidation test inventory (superseded by the unified root test suite). |
| `001` | [`001-add-secret-files-to-gitignore.md`](001-add-secret-files-to-gitignore.md) | Implementation | Added secret, dotenv, key, and credential exclusions to root `.gitignore`. |
| `002` | [`002-consolidate-package-json.md`](002-consolidate-package-json.md) | Implementation | Consolidated Node.js dependencies into root `package.json`. |
| `003` | [`003-consolidate-project-schemas.md`](003-consolidate-project-schemas.md) | Implementation | Converted all 5 projects' data models into namespaced Mongoose schemas in root `models/`. |
| `003b` | [`003b-medicpos-html-pages-in-public.md`](003b-medicpos-html-pages-in-public.md) | Implementation | Created MedicPOS standalone HTML/CSS/JS pages in `public/` *(disambiguated from `003` per PHR 018)*. |
| `004` | [`004-medicpos-backend-system.md`](004-medicpos-backend-system.md) | Implementation | Built MedicPOS Express/TypeScript backend APIs and controllers. |
| `005` | [`005-audit-and-remove-medicpos.md`](005-audit-and-remove-medicpos.md) | Migration / Removal | Audited MedicPOS port, preserved docs/diagrams, and removed original `MedicPOS/` directory. |
| `006` | [`006-configure-saasify-backend.md`](006-configure-saasify-backend.md) | Implementation | Ported SaaSify backend auth, CSRF, security headers, and profile routes. |
| `007` | [`007-configure-saasify-frontend.md`](007-configure-saasify-frontend.md) | Implementation | Created SaaSify standalone HTML frontend in `public/saasify/`. |
| `008` | [`008-audit-and-remove-saasify.md`](008-audit-and-remove-saasify.md) | Migration / Removal | Audited SaaSify port, preserved docs/screenshots, and removed original SaaSify directory. |
| `009` | [`009-port-employee-leave-api-to-express.md`](009-port-employee-leave-api-to-express.md) | Implementation | Ported Laravel Employee Leave Management API to Express/Mongoose. |
| `010` | [`010-audit-and-remove-employee-leave-api.md`](010-audit-and-remove-employee-leave-api.md) | Migration / Removal | Ported email templates, audited Leave API parity, and removed original Laravel directory. |
| `011` | [`011-create-leave-frontend.md`](011-create-leave-frontend.md) | Implementation | Created LeaveFlow standalone HTML frontend in `public/leave/`. |
| `012` | [`012-port-procurement-backend-to-express.md`](012-port-procurement-backend-to-express.md) | Implementation | Ported Procurement System API and numeric role guards to Express/TypeScript. |
| `013` | [`013-audit-and-remove-procurement.md`](013-audit-and-remove-procurement.md) | Migration / Removal | Audited Procurement port, preserved docs, and removed original Procurement directory. |
| `014` | [`014-port-inventory-backend-to-express.md`](014-port-inventory-backend-to-express.md) | Implementation | Ported Django Inventory Management API to Express/Mongoose (`/api/inventory` & `/api/v1`). |
| `015` | [`015-audit-and-remove-inventory.md`](015-audit-and-remove-inventory.md) | Migration / Removal | Audited Inventory port, preserved docs/license, and removed original Django directory. |
| `016` | [`016-create-centralized-readme.md`](016-create-centralized-readme.md) | Documentation | Created unified root `README.md`. |
| `017` | [`017-centralized-jwt-controlling-center.md`](017-centralized-jwt-controlling-center.md) | Implementation | Consolidated all 6 JWT scopes under `helpers/jwt-center.ts`. |
| `018` | [`018-comprehensive-phr-audit-report.md`](018-comprehensive-phr-audit-report.md) | Audit Report | Read-only audit of PHRs `001`–`017` and static security/reproducibility review. |
| `019` | [`019-remediate-audit-findings-and-verification.md`](019-remediate-audit-findings-and-verification.md) | Remediation & Verification | Remediated all PHR 018 findings (JWT secrets, durable revocation, seed guards, lockfile, automated tests, PHR hygiene) with recorded command outputs and exit codes. |
| `020` | [`020-deep-audit-unexecuted-items.md`](020-deep-audit-unexecuted-items.md) | Deep Audit | Audited previously unexecuted items (live MongoDB, dependency vulnerabilities, migration/rollback, CI, preserved doc credentials). |
| `021` | [`021-remediate-deep-audit-and-mongodb-verification.md`](021-remediate-deep-audit-and-mongodb-verification.md) | Remediation & Verification | Pruned legacy deps to 0 prod vulnerabilities, verified live MongoDB integration (TTL revocation, seeders, 5-module flows, migrations & backup/restore), added CI workflow & Docker Compose, and cleaned preserved docs. |
| `020` | [`020-deep-audit-unexecuted-items.md`](020-deep-audit-unexecuted-items.md) | Deep Audit | Audited live-runtime readiness, MongoDB availability, dependency vulnerabilities, migration/rollback evidence, CI, and retained credential examples. |
