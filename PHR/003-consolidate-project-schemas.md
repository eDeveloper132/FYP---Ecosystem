# PHR 003 — Consolidate All Project Schemas into Root `models/`

- **Date & Time:** 2026-12-14 01:36 (+05:00)
- **Request:** Make all projects' schemas in the base project and remove them from the individual subprojects.

## Decisions Confirmed with User

1. Convert all 5 projects' database models (Mongoose, Laravel Eloquent/Migrations, Django ORM, Spring Boot JPA/SQL) into TypeScript Mongoose schemas in root `models/`, namespaced per module so overlapping `User` and `Item` models do not collide.
2. Remove backend model/entity files, migrations, and `MedicPOS/DBQ` SQL scripts from all 5 subprojects, while keeping `MedicPOS/frontend/src/app/core/models/*.ts` Angular frontend TypeScript interfaces intact.

## Work Completed

### 1. Created 26 Namespaced Mongoose Schemas in Root `models/`
- **Barrel export:** `models/index.ts`
- **SaaSify (`models/saasify/`, 1 model):** `SaasifyUser` (`saasify_users`) with bcrypt pre-save hashing and `comparePassword`.
- **Procurement (`models/procurement/`, 5 models):** `ProcurementUser`, `ProcurementEmployee`, `ProcurementItem`, `ProcurementItemRequest`, `ProcurementPurchasedItem`.
- **Employee Leave (`models/leave/`, 3 models):** `LeaveUser`, `LeaveType`, `LeaveRequest`.
- **Inventory (`models/inventory/`, 7 models):** `InventoryAuthUser`, `InventoryBusiness`, `InventoryCategory`, `InventoryItem`, `InventoryStock`, `InventorySupplier`, `InventoryTransaction`.
- **MedicPOS (`models/medicpos/`, 10 models):** `MedicPosUser`, `MedicPosMedicine`, `MedicPosBatch`, `MedicPosStockBarcode`, `MedicPosBill`, `MedicPosBillItem`, `MedicPosPayment`, `MedicPosReturn`, `MedicPosReturnItem`, `MedicPosAuditLog`.

### 2. Updated Node Subproject Imports
- Updated `SaaSify-Dashboard-Subscription-Management/backend/src/routes/auth.ts` and `profile.ts` to import `{ SaasifyUser as User }` from `../../../../models/saasify/User.js`.
- Updated all 9 controllers in `Procurement-System-ServerSide/controllers/` to reference `../../models/procurement/*`.

### 3. Removed Schema, Model, Entity, and Migration Files from All 5 Subprojects
- `SaaSify-Dashboard-Subscription-Management/backend/src/models/`
- `Procurement-System-ServerSide/model/`
- `employee-leave-management-api/app/Models/` and `employee-leave-management-api/database/migrations/`
- `Inventory_management_system/*/models.py` and `Inventory_management_system/*/migrations/` (all 7 Django apps)
- `MedicPOS/src/main/java/com/medicalstore/pos/entity/` and `MedicPOS/DBQ/`

### 4. Preserved Frontend Interfaces
- Kept `MedicPOS/frontend/src/app/core/models/*.ts` (6 Angular frontend DTO/type files).

## Verification

- Verified `models/` contains all 26 schema files + 5 module `index.ts` files + root `models/index.ts` (32 files total).
- Verified zero backend model/entity/migration/SQL files remain in subprojects.
- Ran strict `tsc --noEmit` on `models/index.ts`: zero syntax or TypeScript errors (only missing `mongoose`/`bcryptjs` module declarations since root `node_modules` is not installed yet).
