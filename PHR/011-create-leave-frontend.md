# PHR 011: Create Full Employee Leave Management Frontend (`public/leave/`)

- **Date:** 2026-12-14
- **Request:** Now create full leave frontend by yourself, make a plan and implement it.
- **Status:** Completed

## 1. Architecture & Plan
Built **LeaveFlow**, a zero-build-step, framework-free HTML/CSS/JS frontend under `public/leave/` served automatically at `/leave/*` by Express (`app.use(express.static('public'))`), wired to all 30 `/api/leave/*` endpoints with full Light & Dark mode, Bearer JWT session management, and role-aware navigation (Admin vs. Employee).

## 2. Files Created & Updated
| File | Purpose / API Endpoints Wired |
|---|---|
| `public/leave/css/leave.css` | Emerald/Teal & Slate light/dark design system, responsive sidebar shell, modals, tables, progress/bar charts, toasts |
| `public/leave/js/leave-core.js` | Shared `LeaveApp` runtime: Bearer JWT auth (`localStorage`), API client with 401 redirect & Laravel-style 422 error parsing, working-days calculator (excluding Sat/Sun), role-aware sidebar/topbar shell, theme switcher, toasts |
| `public/leave/index.html` | Public portal entry, live API health (`GET /api/leave/health`), live public leave policies (`GET /api/leave/leave-types`), seeded demo credentials |
| `public/leave/login.html` | Sign-in form (`POST /api/leave/login`) with 1-click Admin & Employee demo autofill |
| `public/leave/register.html` | Employee self-registration (`POST /api/leave/register`) |
| `public/leave/dashboard.html` | Role-aware dashboard: Admin KPIs & monthly ratio (`GET /api/leave/admin/dashboard`) vs. Employee personal annual balance cards & recent requests (`GET /api/leave/leave-types`, `GET /api/leave/leave-requests`) |
| `public/leave/requests.html` | Filterable leave requests table (`GET /api/leave/leave-requests`), Apply modal with live working-day count (`POST /api/leave/leave-requests`), Detail modal (`GET /api/leave/leave-requests/:id`), Edit (`PUT`) & Delete (`DELETE`) for pending requests |
| `public/leave/approvals.html` | Admin FIFO approval queue (`GET /api/leave/admin/leave-requests/pending`), Approve (`POST .../approve`), Reject with required reason (`POST .../reject`), and inline Employee Balance inspection (`GET /api/leave/admin/reports/employee/:id`) |
| `public/leave/employees.html` | Admin employee directory (`GET /api/leave/employees`) with search/department filter, Edit modal (`GET`/`PUT /api/leave/employees/:id`), Delete (`DELETE`), and Employee Leave History & Balance modal (`GET /api/leave/admin/reports/employee/:id`) |
| `public/leave/leave-types.html` | Public/Employee read-only view + Admin full CRUD (`GET`, `POST`, `PUT`, `DELETE /api/leave/leave-types/:id`) |
| `public/leave/reports.html` | Admin tabbed analytics suite wiring all 8 reporting endpoints: Monthly Report, Leave Balance Summary, Department Analytics, Leave Trends & Year Comparison, Attendance Patterns, Advanced Search (paginated & sortable), and direct browser CSV download (`GET /api/leave/reports/export-csv`) |
| `public/leave/profile.html` | Profile viewer & updater (`GET /api/leave/me`, `GET`/`PUT /api/leave/employees/:id`, optional password update) and Sign Out (`POST /api/leave/logout`) |
| `index.ts` | Updated static frontend & unified API comments to include LeaveFlow |

## 3. Verification
- `node --check public/leave/js/leave-core.js`: Exit code `0`.
- Inline `<script>` syntax + internal `/leave/*` link check across all 10 HTML pages:
  - `HTML_FILES: 10`
  - `INLINE_SCRIPTS_OK: 10`
  - `BROKEN_LINKS: 0`
- Live Express HTTP probe against all 14 URLs (`/leave/`, all 10 `.html` pages, `leave.css`, `leave-core.js`, and `/api/leave/health`):
  - `PROBED_URLS: 14 ALL_200: true`
