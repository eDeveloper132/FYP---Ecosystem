# PHR 009 — Port Employee Leave Management API (PHP/Laravel) to Express + TypeScript + Mongoose

- **Date & Time:** 2026-12-14 13:21 (+05:00)
- **Request:** Port `employee-leave-management-api` (PHP/Laravel) into the unified base Express + TypeScript + Mongoose project using the existing `models/leave/` schemas.

## Audit of Original Laravel API

Inspected `employee-leave-management-api/routes/api.php`, all 6 controllers (`AuthController`, `EmployeeController`, `LeaveTypeController`, `LeaveRequestController`, `AdminController`, `ReportController`), `DateHelper`, `CheckRole`, and database seeders (`LeaveTypeSeeder`, `UserSeeder`).

## Work Completed

### 1. Types, Helpers, Middleware & Seeder
- **`types/leave.types.ts`**: `LeaveAuthenticatedUser`, `LeaveJwtPayload`, `LeaveAuthRequest`.
- **`helpers/leave-date.helper.ts`**: Port of `DateHelper` (`calculateWorkingDays` excluding Saturdays/Sundays, `isValidDateRange`, `isPastDate`, `parseIsoDateStart`, `formatMonthName`, `formatMonthYear`).
- **`helpers/leave-jwt.helper.ts`**: Scoped HS256 Bearer token signing/verification + in-memory token revocation on logout (mirroring Sanctum token revocation).
- **`middlewares/leave-auth.middleware.ts`**: `requireLeaveAuth` and `requireLeaveRole` (port of `auth:sanctum` + `CheckRole`).
- **`config/seed-leave.ts`**: Port of `LeaveTypeSeeder` (Annual Leave 14d, Sick Leave 7d, Casual Leave 5d) and `UserSeeder` (`admin@example.com`, `kasun@example.com`, `nimal@example.com`, `saman@example.com`, password `password123`).

### 2. All 6 Leave Controllers (`controllers/leave/`)
- `auth.controller.ts` — `register`, `login`, `logout`, `me`.
- `employee.controller.ts` — `index`, `show`, `update`, `destroy` (with self-access enforcement for employees and self-deletion guard for admins).
- `leave-type.controller.ts` — `index`, `show`, `store`, `update`, `destroy` (with 409 conflict guard when linked to existing leave requests).
- `leave-request.controller.ts` — `index` (filtered by status, leave_type_id, date range), `show`, `store` (working-day calculation, overlap detection, annual leave balance validation), `update` (pending-only), `destroy` (pending-only).
- `admin.controller.ts` — `dashboard`, `pendingRequests`, `approveLeaveRequest`, `rejectLeaveRequest`, `employeeLeaveHistory`, `monthlyReport`.
- `report.controller.ts` — `leaveBalanceSummary`, `departmentAnalytics`, `leaveTrends`, `yearComparison`, `attendancePatterns`, `exportCSV`, `advancedSearch` (paginated + multi-filter).

### 3. Routes & Base Server Integration
- Created `routes/leave/index.ts` exposing all 30 ported endpoints under `/api/leave/*`.
- Mounted `leaveRoutes` at `/api/leave` in `routes/index.ts` and wired `seedLeaveDefaults()` in `index.ts`.
- Added `"models/leave/**/*.ts"` to `tsconfig.json` `include`.

## Files Created / Modified

- **Created:** `types/leave.types.ts`, `helpers/leave-date.helper.ts`, `helpers/leave-jwt.helper.ts`, `middlewares/leave-auth.middleware.ts`, `config/seed-leave.ts`, `controllers/leave/auth.controller.ts`, `controllers/leave/employee.controller.ts`, `controllers/leave/leave-type.controller.ts`, `controllers/leave/leave-request.controller.ts`, `controllers/leave/admin.controller.ts`, `controllers/leave/report.controller.ts`, `routes/leave/index.ts`, `PHR/009-port-employee-leave-api-to-express.md`
- **Modified:** `routes/index.ts`, `index.ts`, `tsconfig.json`

## Verification

- `tsc` compiled cleanly with 0 errors across MedicPOS + SaaSify + Employee Leave API.
- Live smoke tests passed: `calculateWorkingDays` weekend exclusion (`PASS`), Leave JWT sign/verify/revoke (`PASS`), `GET /api/health` (`200`, `MedicPOS,SaaSify,EmployeeLeaveAPI`), `GET /api/leave/health` (`200`), `POST /api/leave/register` validation (`422`), `GET /api/leave/me` (`401`), `GET /api/leave/admin/dashboard` (`401`), `GET /api/leave/reports/export-csv` (`401`).
