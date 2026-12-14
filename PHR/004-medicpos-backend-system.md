# PHR 004 — Build Complete MedicPOS Backend System in Base Project

- **Date & Time:** 2026-12-14 12:40 (+05:00)
- **Request:** Make whole backend system for MedicPOS in base project using `controllers`, `helpers`, `routes`, `models`, `middlewares`, and supporting folders.

## Architecture & Folders Created

Ported the entire MedicPOS Spring Boot backend (`MedicPOS/src/main/java/com/medicalstore/pos`) into a modular Express + TypeScript + Mongoose backend in the base workspace:

### 1. `types/`
- `types/medicpos.types.ts` — Shared role, status, payment mode, return type enums, and `AuthRequest` / `AuthenticatedUser` interfaces.
- `types/bcrypt.d.ts` — Ambient TypeScript declarations for `bcrypt`.

### 2. `config/`
- `config/env.ts` — Environment configuration (`PORT`, `MONGO_URI` / `DATABASE_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN_SECONDS`, `LOW_STOCK_THRESHOLD`, `SEED_DEFAULT_USERS`).
- `config/db.ts` — Mongoose connection and disconnect helpers.
- `config/seed.ts` — Seeds the 7 default MedicPOS role accounts (`admin`, `cashier`, `stockmonitor`, `stockkeeper`, `customersupport`, `analyst`, `manager`, default password `password123`) if not already present.

### 3. `models/`
- `models/user.model.ts` (`medicpos_users`)
- `models/medicine.model.ts` (`medicpos_medicines`)
- `models/batch.model.ts` (`medicpos_batches`, including nested `barcodes[]`)
- `models/bill.model.ts` (`medicpos_bills`, including nested `items[]` and `payments[]`)
- `models/return.model.ts` (`medicpos_returns`, including nested `items[]`)
- `models/audit-log.model.ts` (`medicpos_audit_logs`)
- `models/index.ts` — Barrel exports.

### 4. `helpers/`
- `helpers/api-error.helper.ts` — `AppError` class and `asyncHandler` wrapper.
- `helpers/jwt.helper.ts` — Zero-dependency RFC 7519 HS256 JWT `signJwt` and `verifyJwt` built with `node:crypto`.
- `helpers/password.helper.ts` — `bcrypt` password hashing and verification.
- `helpers/audit.helper.ts` — `logAudit` and `extractClientIp` helpers.
- `helpers/formatter.helper.ts` — Currency rounding, bill/return/payment reference generators, ObjectId validation, and DTO serializers matching the MedicPOS frontend contract.
- `helpers/pdf.helper.ts` — Zero-dependency PDF 1.4 invoice generator for bill PDF downloads.

### 5. `middlewares/`
- `middlewares/auth.middleware.ts` — Bearer JWT / cookie authentication (`authenticate`) and role-based access control (`authorizeRoles`).
- `middlewares/error.middleware.ts` — Global Express error handler (`AppError`, Mongoose validation/cast/duplicate key errors).
- `middlewares/not-found.middleware.ts` — 404 JSON response handler for unmatched `/api/*` endpoints.

### 6. `controllers/` (8 modules)
- `controllers/auth.controller.ts` — Login (JWT + audit) and logout (audit + clear cookie).
- `controllers/medicine.controller.ts` — CRUD, search by name/barcode, barcode exact/prefix lookup, status updates, and live stock aggregation (`totalStock`, `availableStock`, `expiredStock`, `lowStock`, `outOfStock`).
- `controllers/batch.controller.ts` — CRUD, by medicine, expired, low-stock, barcode lookup, stock update, and batch barcodes management.
- `controllers/billing.controller.ts` — Atomic FEFO (First-Expired, First-Out) bill creation with GST calculation, split payments (`CASH`/`UPI`/`CARD`), stock deduction, bill listing/lookup, bill cancellation with stock restoration, and PDF invoice download.
- `controllers/return.controller.ts` — Full/partial returns with proportional refund calculation, over-return guard, original-batch stock restoration, and return history queries.
- `controllers/report.controller.ts` — Daily sales report, cashier sales report, GST report (CGST/SGST HSN-wise breakup), and comprehensive stock report.
- `controllers/user.controller.ts` — List users, get by ID, create user, change password, activate/deactivate account (with self-deactivation guard).
- `controllers/audit-log.controller.ts` — All logs, login/logout logs, date-range logs, user logs, clear all, clear login/logout.

### 7. `routes/` (9 modules)
- `routes/auth.routes.ts` (`/api/auth`)
- `routes/medicine.routes.ts` (`/api/pharmacist/medicines`)
- `routes/batch.routes.ts` (`/api/pharmacist/batches`)
- `routes/billing.routes.ts` (`/api/cashier/bills`)
- `routes/return.routes.ts` (`/api/cashier/returns`)
- `routes/report.routes.ts` (`/api/admin/reports`)
- `routes/user.routes.ts` (`/api/admin/users`)
- `routes/audit-log.routes.ts` (`/api/admin/audit`)
- `routes/index.ts` (mounts all routers + `GET /api/health`)

### 8. Entry Point & Frontend Compatibility Updates
- Updated `index.ts` to connect MongoDB, seed default users, mount `express.static('public')`, `/api`, 404 handler, and global error handler.
- Updated `tsconfig.json` (`types: ["node"]`, explicit `include`/`exclude` for base project files).
- Updated `public/js/medicpos-core.js` to default API base URL to same-origin `${window.location.origin}/api` when served via HTTP, and quoted string IDs in `public/inventory.html`, `public/medicines.html`, `public/returns.html`, and `public/user-management.html` for MongoDB ObjectId compatibility.

## Verification

- `tsc --noEmit`: Passed with 0 errors across all strict TypeScript modules.
- Live Express + helper smoke test: Verified HS256 JWT sign/verify, PDF 1.4 invoice generation, `GET /api/health` (`200 ok`), static `GET /login.html` (`200`), protected route `GET /api/pharmacist/medicines` (`401`), and unknown API route `GET /api/nonexistent` (`404`).
