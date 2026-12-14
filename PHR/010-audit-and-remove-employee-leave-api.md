# PHR 010: Audit & Remove `employee-leave-management-api`

- **Date:** 2026-12-14
- **Request:** Inspect `employee-leave-management-api` and check what is left to copy vs. what is done; once everything is converted and copied into the base project, delete `employee-leave-management-api`.
- **Status:** Completed

## 1. File-by-File Parity Audit

### Already Converted & Done in Base Project
| Original (`employee-leave-management-api/`) | Ported Location in Base Project | Status |
|---|---|---|
| `routes/api.php` (30 endpoints) | `routes/leave/index.ts` (mounted at `/api/leave/*` in `routes/index.ts`) | Done |
| `app/Http/Controllers/AuthController.php` | `controllers/leave/auth.controller.ts` | Done |
| `app/Http/Controllers/EmployeeController.php` | `controllers/leave/employee.controller.ts` | Done |
| `app/Http/Controllers/LeaveTypeController.php` | `controllers/leave/leave-type.controller.ts` | Done |
| `app/Http/Controllers/LeaveRequestController.php` | `controllers/leave/leave-request.controller.ts` | Done |
| `app/Http/Controllers/AdminController.php` | `controllers/leave/admin.controller.ts` | Done |
| `app/Http/Controllers/ReportController.php` | `controllers/leave/report.controller.ts` | Done |
| `app/Http/Middleware/CheckRole.php` + Sanctum auth | `middlewares/leave-auth.middleware.ts`, `helpers/leave-jwt.helper.ts`, `types/leave.types.ts` | Done |
| `app/Helpers/DateHelper.php` | `helpers/leave-date.helper.ts` | Done |
| `database/seeders/LeaveTypeSeeder.php`, `UserSeeder.php`, `DatabaseSeeder.php` | `config/seed-leave.ts` (invoked in `index.ts`) | Done |
| Eloquent Models (`User`, `LeaveType`, `LeaveRequest`) | `models/leave/User.ts`, `LeaveType.ts`, `LeaveRequest.ts`, `index.ts` | Done |

### Gaps Found & Closed During This Audit
| Original (`employee-leave-management-api/`) | Action Taken | Destination |
|---|---|---|
| `app/Mail/LeaveRequestSubmitted.php`, `LeaveApproved.php`, `LeaveRejected.php` + `resources/views/emails/leave-request-submitted.blade.php`, `leave-approved.blade.php`, `leave-rejected.blade.php` | Ported all 3 styled HTML email templates and Mailables (with HTML escaping, best-effort `try/catch` dispatch, structured log fallback, and pluggable `setLeaveMailTransport` hook) and wired into leave submission (`store`), approval (`approveLeaveRequest`), and rejection (`rejectLeaveRequest`). | `helpers/leave-mail.helper.ts`, `controllers/leave/leave-request.controller.ts`, `controllers/leave/admin.controller.ts` |
| `README.md` | Copied | `docs/leave/README.md` |
| `API_DOCUMENTATION.md` | Copied | `docs/leave/API_DOCUMENTATION.md` |
| `LICENSE` | Copied | `docs/leave/LICENSE` |

### Obsolete Laravel/PHP Scaffolding (Not Needed in Base Express Project)
- Framework config & bootstrapping: `artisan`, `composer.json`, `composer.lock`, `phpunit.xml`, `vite.config.js`, `.editorconfig`, `.env.example`, `.gitattributes`, `.gitignore`, `bootstrap/*`, `config/*.php`, `app/Http/Controllers/Controller.php`, `app/Providers/AppServiceProvider.php`.
- Default web/test boilerplate: `public/*`, `resources/css/app.css`, `resources/js/*`, `resources/views/welcome.blade.php`, `routes/web.php` (default welcome route only), `routes/console.php`, `storage/**/.gitignore`, `database/factories/UserFactory.php`, `tests/TestCase.php`, `tests/Feature/ExampleTest.php`, `tests/Unit/ExampleTest.php`.

## 2. Cleanup & Removal
- Deleted `e:\Ecosystem - FYP\employee-leave-management-api\` (`Test-Path` confirmed `False`).
- Removed `"employee-leave-management-api"` from `tsconfig.json` `exclude`.

## 3. Verification
- `tsc --noEmit`: Passed with exit code `0` (0 TypeScript errors).
- Runtime smoke test of `helpers/leave-mail.helper.ts`:
  - `SUBMIT_ESCAPED: true` (HTML escaping prevents XSS in rendered templates)
  - `APPROVED_SUBJECT: true`
  - `REJECTED_REASON: true`
  - `TRANSPORT_CALLED: true`
