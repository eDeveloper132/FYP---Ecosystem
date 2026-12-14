# PHR 012: Port `Procurement-System-ServerSide` Backend to Base Express/TS Project

- **Date:** 2026-12-14
- **Request:** Now this `Procurement-System-ServerSide`
- **Status:** Completed

## 1. Architecture & Changes
Ported the complete `Procurement-System-ServerSide` backend (Express/JS/Mongoose) into the unified base TypeScript/Express/Mongoose project under `/api/procurement/*`, reusing the existing Mongoose models in `models/procurement/`.

### Files Created
- `types/procurement.types.ts` — `PROCUREMENT_ROLES` (`Admin: 5150`, `Editor: 1984`, `User: 2001`, `Company: 1892`, `Supplier: 1738`, `Employee: 1776`), JWT payload interfaces, and `ProcurementAuthRequest`.
- `helpers/procurement-jwt.helper.ts` — Zero-dependency HS256 JWT signing & verification (`node:crypto`) with isolated `procurement-access` and `procurement-refresh` scopes.
- `middlewares/procurement-auth.middleware.ts` — `verifyProcurementJWT` (Bearer access token validation) and `verifyProcurementRoles(...allowedRoles)`.
- `config/seed-procurement.ts` — Idempotent startup seeder creating 4 role-specific demo accounts (`proc_admin`, `proc_supplier`, `proc_company`, `proc_employee`; password `password123`) and 3 sample supplier catalog items.
- `controllers/procurement/auth.controller.ts` — `handleRegister`, `handleLogin`, `handleRefreshToken`, `handleLogout`, `handleMe`.
- `controllers/procurement/employees.controller.ts` — Full CRUD for `ProcurementEmployee`.
- `controllers/procurement/items.controller.ts` — Full CRUD for `ProcurementItem`.
- `controllers/procurement/item-requests.controller.ts` — Full CRUD for `ProcurementItemRequest`.
- `controllers/procurement/purchased-items.controller.ts` — Full CRUD for `ProcurementPurchasedItem` (fixed boolean toggle bug so `purchaseApproved: false` can also be saved, and defaults `purchaseApproved` to `false` on creation).
- `controllers/procurement/users.controller.ts` — Admin user listing, detail, role updates, and deletion (strips `password` and `refreshToken` from responses).
- `routes/procurement/index.ts` — Complete route tree under `/api/procurement/*` matching original role guards (`employees`, `items`, `itemRequests`, `purchasedItems`, `users`, plus auth endpoints and `/health`).

### Files Updated
- `config/env.ts` — Added `procurementAccessSecret`, `procurementRefreshSecret`, `procurementAccessTtlSeconds`, and `procurementRefreshTtlSeconds`.
- `routes/index.ts` — Mounted `procurementRoutes` at `/api/procurement` and added `'ProcurementAPI'` to `/api/health`.
- `index.ts` — Invoked `seedProcurementDefaults()` on DB startup.
- `tsconfig.json` — Added `models/procurement/**/*.ts` to `include`.

### Key Improvements Over Original JS
- Validated MongoDB `ObjectId` parameters cleanly to avoid unhandled `CastError`s.
- Wrapped all controllers in `asyncHandler` so errors always return JSON responses instead of hanging requests.
- Safe numeric role extraction (`typeof v === 'number'`) avoiding Mongoose subdocument metadata leakage.
- Environment-aware refresh cookie attributes (`sameSite: 'lax'` in dev, `'none'` + `secure` in prod) so `http://localhost` works reliably.
- Never exposes password hashes or refresh tokens in `/api/procurement/users`.

## 2. Verification
- `tsc --noEmit`: Passed with exit code `0` (0 TypeScript errors).
- Live smoke tests (ephemeral Express instance):
  - `JWT_ACCESS_OK: true`
  - `JWT_REFRESH_OK: true`
  - `JWT_SCOPE_ISOLATED: true`
  - `API_HEALTH_HAS_PROC: true`
  - `PROC_HEALTH: 200`
  - `REGISTER_400: 400`
  - `REFRESH_401: 401`
  - `LOGOUT_204: 204`
  - `ITEMS_NO_AUTH_401: 401`
  - `ITEMS_BAD_JWT_403: 403`
  - `ME_200: 200`
  - `SUPPLIER_ONLY_BLOCKS_EMP_401: 401`
  - `ADMIN_ONLY_BLOCKS_EMP_401: 401`
