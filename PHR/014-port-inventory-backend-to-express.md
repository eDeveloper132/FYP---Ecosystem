# PHR 014: Port `Inventory_management_system` (Django DRF) to Base Express/TS Project

- **Date:** 2026-12-14
- **Request:** Now this `Inventory_management_system`
- **Status:** Completed

## 1. Architecture & Changes
Ported all 7 Django REST Framework apps from `Inventory_management_system/` into the unified Express/TypeScript/Mongoose project under **`/api/inventory/*`** (plus legacy Django-compatible alias **`/api/v1/*`**), wired directly to the existing Mongoose models in `models/inventory/`.

### Files Created
- `types/inventory.types.ts` — `InventoryTokenPayload`, `InventoryAuthenticatedUser`, `InventoryAuthRequest`.
- `helpers/inventory-jwt.helper.ts` — Native `node:crypto` HS256 token signer/verifier with isolated `scope: 'inventory'` and in-memory revocation for logout.
- `middlewares/inventory-auth.middleware.ts` — `requireInventoryAuth` supporting both `Authorization: Token <token>` (DRF style) and `Authorization: Bearer <token>`, plus `serializeInventoryUser`.
- `config/seed-inventory.ts` — Idempotent startup seeder creating `inv_superadmin` (`SUPERADMIN`), `inv_client` (`CLIENT`), `inv_worker` (`WORKER`), default business (`Ecosystem Warehouse`), 2 categories, 2 suppliers, 2 items, and initial stocks (password `password123`).
- `controllers/inventory/auth.controller.ts` — `login`, `register` (enforces exact Django role hierarchy: `WORKER` forbidden, `CLIENT` can only register `WORKER` linked to their own business, `SUPERADMIN` unrestricted), `profile`, `logout`, `listUsers`.
- `controllers/inventory/business.controller.ts` — Role-scoped `getBusinesses` (`?pk=` or `/:pk`), `createBusiness` (`WORKER` forbidden), `updateBusiness`, `deleteBusiness`.
- `controllers/inventory/category.controller.ts` — Full CRUD for `InventoryCategory` (supports `?business_id=` filter).
- `controllers/inventory/item.controller.ts` — Full CRUD for `InventoryItem` (supports `?business_id=` & `?category_id=`).
- `controllers/inventory/stock.controller.ts` — Full CRUD for `InventoryStock` (fixed original Django `DeleteStock(CreateAPIView)` bug so deletion actually deletes).
- `controllers/inventory/supplier.controller.ts` — Full CRUD for `InventorySupplier`.
- `controllers/inventory/transaction.controller.ts` — Full CRUD for `InventoryTransaction` (auto-computes `totalPrice = item.price * quantity` when omitted).
- `routes/inventory/index.ts` — Mounts `/health`, `/users/*`, `/business/*`, `/categories/*`, `/items/*`, `/stocks/*`, `/suppliers/*`, `/transactions/*` supporting both Django-style (`/one/:pk`, `/create`, `/update/:pk`, `/delete/:pk`) and clean RESTful (`/:pk`) endpoints.

### Files Updated
- `routes/index.ts` — Mounted `inventoryRoutes` at `/api/inventory` and `/api/v1`; added `'InventoryAPI'` to `/api/health`.
- `index.ts` — Invoked `seedInventoryDefaults()` on startup.
- `tsconfig.json` — Added `models/inventory/**/*.ts` to `include`.

## 2. Verification
- `tsc --noEmit`: Passed with exit code `0` (0 TypeScript errors).
- Live smoke tests (ephemeral Express instance):
  - `INV_JWT_VALID: true`, `INV_JWT_REVOKED: true`
  - `API_HEALTH_HAS_INV: true`, `INV_HEALTH_200: 200`, `V1_HEALTH_200: 200`
  - `LOGIN_400: 400`, `PROFILE_401: 401`, `PROFILE_BAD_TOKEN_401: 401`, `BUSINESS_401: 401`
  - `CAT_INVALID_ID_404: 404`, `SUPPLIER_400: 400`, `TX_400: 400`
