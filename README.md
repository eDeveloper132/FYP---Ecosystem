# FYP Ecosystem — Unified Enterprise Platform

A unified, full-stack **TypeScript + Express 5 + MongoDB (Mongoose)** enterprise platform consolidating five business systems into a single codebase, runtime, and database layer:

1. **MedicPOS** — Pharmacy / Medical Store Point-of-Sale, Inventory Batches, Billing, Returns, Reports & Audit Logs
2. **SaaSify** — SaaS Subscription Management Dashboard with Cookie JWT Auth, CSRF Protection & Security Headers
3. **LeaveFlow (Employee Leave Management)** — Leave Requests, Weekend-Aware Working-Day Engine, FIFO Admin Approval Queue, Email Templates & HR Analytics/CSV Export *(ported from Laravel/PHP)*
4. **Procurement System** — Multi-Role Procurement Workflow (Admin, Editor, Company, Supplier, Employee) with Access/Refresh JWT Auth
5. **Inventory Management System** — Multi-Tenant Business, Category, Item, Stock, Supplier & Transaction Management *(ported from Django REST Framework)*

---

## Platform Module Matrix

| Module | API Base Path | Frontend URL | Auth Mechanism | Module Docs |
|---|---|---|---|---|
| **Ecosystem Health & JWT Center** | `/health`, `/api/health`, `/api/jwt/status` | — | `/health` & `/api/health` public (no JWT telemetry); `/api/jwt/status` MedicPOS Admin only | — |
| **MedicPOS** | `/api/auth/*`, `/api/pharmacist/*`, `/api/cashier/*`, `/api/admin/*` | [`/`](public/index.html) | Centralized JWT Center (`scope: 'medicpos'`) | [docs/medicpos/README.md](docs/medicpos/README.md) |
| **SaaSify** | `/api/saasify/*` + `/api/csrf`, `/api/profile`, `/api/protected` | [`/saasify/`](public/saasify/index.html) | Centralized JWT Center (`scope: 'saasify'`) + CSRF | [docs/saasify/README.md](docs/saasify/README.md) |
| **Employee Leave (LeaveFlow)** | `/api/leave/*` | [`/leave/`](public/leave/index.html) | Centralized JWT Center (`scope: 'leave'`) | [docs/leave/README.md](docs/leave/README.md) · [API Docs](docs/leave/API_DOCUMENTATION.md) |
| **Procurement System** | `/api/procurement/*` | API-only | Centralized JWT Center (`procurement-access` / `procurement-refresh`) | [docs/procurement/README.md](docs/procurement/README.md) |
| **Inventory System** | `/api/inventory/*` + legacy `/api/v1/*` | API-only | Centralized JWT Center (`scope: 'inventory'`, `Token` or `Bearer`) | [docs/inventory/README.md](docs/inventory/README.md) |

---

## Project Structure

```text
Ecosystem - FYP/
├── index.ts                     # Unified Express 5 server entrypoint & startup seeders
├── package.json                 # Consolidated root dependencies & scripts
├── tsconfig.json                # Strict TypeScript (NodeNext ESM) configuration
├── config/
│   ├── env.ts                   # Centralized environment configuration
│   ├── db.ts                    # Shared MongoDB / Mongoose connection
│   ├── seed.ts                  # MedicPOS default users seeder
│   ├── seed-leave.ts            # LeaveFlow default leave types & users seeder
│   ├── seed-procurement.ts      # Procurement default role users & sample items seeder
│   └── seed-inventory.ts        # Inventory default roles, business, items & suppliers seeder
├── controllers/
│   ├── *.controller.ts          # MedicPOS controllers (auth, medicine, batch, billing, return, report, user, audit-log)
│   ├── saasify/                 # SaaSify controllers (auth, csrf, profile)
│   ├── leave/                   # LeaveFlow controllers (auth, employee, leave-type, leave-request, admin, report)
│   ├── procurement/             # Procurement controllers (auth, employees, items, item-requests, purchased-items, users)
│   └── inventory/               # Inventory controllers (auth, business, category, item, stock, supplier, transaction)
├── routes/
│   ├── index.ts                 # Master API router mounting all 5 modules under /api
│   ├── *.routes.ts              # MedicPOS routers
│   ├── saasify/                 # SaaSify routers
│   ├── leave/                   # LeaveFlow router (/api/leave/*)
│   ├── procurement/             # Procurement router (/api/procurement/*)
│   └── inventory/               # Inventory router (/api/inventory/* & /api/v1/*)
├── models/
│   ├── *.model.ts               # MedicPOS Mongoose models
│   ├── saasify/                 # SaaSify Mongoose models
│   ├── leave/                   # LeaveFlow Mongoose models (User, LeaveType, LeaveRequest)
│   ├── procurement/             # Procurement Mongoose models (User, Employee, Item, ItemRequest, PurchasedItem)
│   └── inventory/               # Inventory Mongoose models (AuthUser, Business, Category, Item, Stock, Supplier, Transaction)
├── middlewares/                 # Auth, RBAC, CSRF, security headers, rate limiting, error & 404 handlers
├── helpers/
│   ├── jwt-center.ts            # Centralized JWT Controlling Center (all 6 scopes, signing, verify, revoke, cookies)
│   └── *.helper.ts              # bcrypt password helper, date/mail/PDF/audit/validation utilities
├── types/                       # TypeScript interfaces & role definitions per module
├── public/
│   ├── *.html, css/, js/        # MedicPOS standalone HTML frontend (12 pages)
│   ├── saasify/                 # SaaSify standalone HTML frontend (10 pages)
│   └── leave/                   # LeaveFlow standalone HTML frontend (10 pages)
├── docs/                        # Preserved module READMEs, API references, diagrams, screenshots & licenses
└── PHR/                         # Project History Records documenting every engineering milestone
```

---

## Prerequisites

- **Node.js** `v20+` (verified on `v24.20.0`)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or via MongoDB Atlas
- **TypeScript** (`tsc`)

---

## Setup & Installation

1. **Install dependencies** (from the repository root):
   ```bash
   npm install
   ```

2. **Configure environment variables** — copy [`.env.example`](.env.example) to `.env` in the root directory (never commit `.env`; it is protected by `.gitignore`):

   | Variable | Default | Description |
   |---|---|---|
   | `NODE_ENV` | `development` | Runtime environment (`development` / `production`) |
   | `PORT` | `3000` | HTTP server port |
   | `MONGO_URI` | `mongodb://127.0.0.1:27017/medicpos` | MongoDB connection URI (also supports `MONGO_URL` / `DATABASE_URI`) |
   | `MEDICPOS_JWT_SECRET` | *(required in prod; >= 32 chars)* | Dedicated signing secret for MedicPOS (`medicpos`) JWTs |
   | `SAASIFY_JWT_SECRET` | *(required in prod; >= 32 chars)* | Dedicated signing secret for SaaSify (`saasify`) JWTs |
   | `LEAVE_JWT_SECRET` | *(required in prod; >= 32 chars)* | Dedicated signing secret for LeaveFlow (`leave`) JWTs |
   | `INVENTORY_JWT_SECRET` | *(required in prod; >= 32 chars)* | Dedicated signing secret for Inventory (`inventory`) JWTs |
   | `PROCUREMENT_ACCESS_SECRET` | *(required in prod; >= 32 chars)* | Dedicated signing secret for Procurement access JWTs (`ACCESS_TOKEN_SECRET` alias) |
   | `PROCUREMENT_REFRESH_SECRET` | *(required in prod; >= 32 chars)* | Dedicated signing secret for Procurement refresh JWTs (`REFRESH_TOKEN_SECRET` alias) |
   | `JWT_SECRET` | *(dev-only optional)* | Optional local-development base secret (HMAC-derived into distinct per-scope keys; ignored in production) |
   | `JWT_EXPIRES_IN_SECONDS` | `86400` | Default JWT TTL (24h) |
   | `SAASIFY_JWT_EXPIRES_IN_SECONDS` | `604800` | SaaSify cookie JWT TTL (7 days) |
   | `COOKIE_NAME` | `saasify_token` | SaaSify auth cookie name |
   | `PROCUREMENT_ACCESS_TTL_SECONDS` | `600` | Procurement access token TTL (10 minutes) |
   | `PROCUREMENT_REFRESH_TTL_SECONDS` | `86400` | Procurement refresh token TTL (1 day) |
   | `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin |
   | `LOW_STOCK_THRESHOLD` | `10` | MedicPOS low-stock alert threshold |
   | `SEED_DEFAULT_USERS` | `false` | Opt-in local dev seeding (`true` forbidden when `NODE_ENV=production`) |
   | `SEED_DEFAULT_PASSWORD` | *(required if seeding enabled; >= 12 chars)* | Password applied to locally seeded demo accounts (never logged) |
   | `LEAVE_MAIL_LOG` | `true` | Log LeaveFlow email notifications (`false` to silence) |
   | `COMPANY_NAME` | `Your Company Name` | Company name displayed in LeaveFlow email templates |

3. **Type-check, test, build & start the unified server**:
   ```bash
   npm run typecheck
   npm test
   npm run build
   npm start
   ```
   For local development with Docker MongoDB:
   ```bash
   docker compose up -d mongodb
   ```
   For database migrations, checksummed EJSON backups, and rollback procedures, see [`docs/MIGRATION_AND_ROLLBACK.md`](docs/MIGRATION_AND_ROLLBACK.md):
   ```bash
   npm run migrate:status
   npm run migrate:up
   npm run migrate:rollback
   npm run db:backup -- backups/pre-release
   npm run db:restore -- backups/pre-release --drop
   ```

4. **Verify server health**:
   - Ecosystem health: `GET http://localhost:3000/api/health`
   - Root liveness: `GET http://localhost:3000/health`
   - Module health checks: `/api/leave/health`, `/api/procurement/health`, `/api/inventory/health`

---

## Seeded Demo Accounts (Local Development Opt-In Only)

Demo account seeding is **disabled by default** (`SEED_DEFAULT_USERS=false`) and **strictly blocked in production** (`NODE_ENV=production`). To seed local development accounts on MongoDB connect, set both `SEED_DEFAULT_USERS=true` and a strong `SEED_DEFAULT_PASSWORD` (>= 12 characters) in `.env`:

### MedicPOS (`POST /api/auth/login` · UI: `/login.html`)
| Username | Email | Role |
|---|---|---|
| `admin` | `admin@medicalstore.com` | `ADMIN` |
| `manager` | `manager@medicalstore.com` | `MANAGER` |
| `cashier` | `cashier@medicalstore.com` | `CASHIER` |
| `stockmonitor` | `stockmonitor@medicalstore.com` | `STOCK_MONITOR` |
| `stockkeeper` | `stockkeeper@medicalstore.com` | `STOCK_KEEPER` |
| `customersupport` | `customersupport@medicalstore.com` | `CUSTOMER_SUPPORT` |
| `analyst` | `analyst@medicalstore.com` | `ANALYST` |

### Employee Leave / LeaveFlow (`POST /api/leave/login` · UI: `/leave/login.html`)
| Email | Name | Role | Department |
|---|---|---|---|
| `admin@example.com` | Admin User | `admin` | Management |
| `kasun@example.com` | Kasun Perera | `employee` | IT |
| `nimal@example.com` | Nimal Silva | `employee` | HR |
| `saman@example.com` | Saman Fernando | `employee` | Finance |

*Also seeds 3 default leave policies: Annual Leave (14 days), Sick Leave (7 days), Casual Leave (5 days).*

### Procurement System (`POST /api/procurement/auth`)
| Username | Company | Roles |
|---|---|---|
| `proc_admin` | Ecosystem HQ | `Admin (5150)`, `Editor (1984)`, `User (2001)` |
| `proc_supplier` | Apex Supply Co | `Supplier (1738)`, `User (2001)` |
| `proc_company` | Nova Enterprises | `Company (1892)`, `User (2001)` |
| `proc_employee` | Nova Enterprises | `Employee (1776)`, `User (2001)` |

### Inventory Management (`POST /api/inventory/users/login`)
| Username | Role | Notes |
|---|---|---|
| `inv_superadmin` | `SUPERADMIN` | Full access across all businesses & users |
| `inv_client` | `CLIENT` | Owns seeded business `Ecosystem Warehouse` |
| `inv_worker` | `WORKER` | Assigned to `inv_client` & `Ecosystem Warehouse` |

### SaaSify (`POST /api/saasify/auth/signup` · UI: `/saasify/signup.html`)
Register any new user directly via the signup page or API (CSRF token fetched automatically from `GET /api/csrf/token`).

---

## API Reference Overview

### 1. MedicPOS (`/api`)
- **Auth:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Medicines & Batches:** `GET/POST /api/pharmacist/medicines`, `GET/PUT/DELETE /api/pharmacist/medicines/:id`, `GET/POST /api/pharmacist/batches`, expiry & low-stock alerts
- **Billing & Returns:** `GET/POST /api/cashier/bills`, PDF bill download, `GET/POST /api/cashier/returns`
- **Reports, Users & Audit:** `GET /api/admin/reports/*`, `GET/POST/PUT/DELETE /api/admin/users`, `GET /api/admin/audit/*`

### 2. SaaSify (`/api/saasify` & direct aliases)
- **CSRF:** `GET /api/csrf/token`, `GET /api/saasify/csrf/token`
- **Auth:** `POST /api/saasify/auth/signup`, `POST /api/saasify/auth/login`, `POST /api/saasify/auth/logout`, `GET /api/saasify/auth/me`
- **Profile & Protected:** `GET/PUT /api/profile`, `GET /api/protected`

### 3. Employee Leave Management (`/api/leave`)
- **Public:** `GET /health`, `POST /register`, `POST /login`, `GET /leave-types`, `GET /leave-types/:id`
- **Authenticated:** `POST /logout`, `GET /me`, `GET/PUT /employees/:id`, `GET/POST/PUT/DELETE /leave-requests(/:id)`
- **Admin Only:**
  - Employees & Policies: `GET /employees`, `DELETE /employees/:id`, `POST/PUT/DELETE /leave-types(/:id)`
  - Dashboard & Approvals: `GET /admin/dashboard`, `GET /admin/leave-requests/pending`, `POST /admin/leave-requests/:id/approve`, `POST /admin/leave-requests/:id/reject`
  - Reports & Analytics: `GET /admin/reports/employee/:id`, `GET /admin/reports/monthly`, `GET /reports/leave-balance-summary`, `GET /reports/department-analytics`, `GET /reports/leave-trends`, `GET /reports/year-comparison`, `GET /reports/attendance-patterns`, `GET /reports/export-csv`, `GET /reports/advanced-search`

### 4. Procurement System (`/api/procurement`)
- **Auth:** `GET /health`, `POST /register`, `POST /auth` (alias `/login`), `GET /refresh`, `GET/POST /logout`, `GET /me`
- **Resources (JWT + Numeric Role Guards):**
  - `/employees` (`GET` all; `POST`/`PUT` Admin/Editor; `DELETE` Admin)
  - `/items` (`GET` all; `POST`/`PUT`/`DELETE` Supplier)
  - `/itemRequests` (`GET` all; `POST`/`DELETE` Employee; `PUT` Employee/Supplier)
  - `/purchasedItems` (`GET` all; `POST`/`DELETE` Employee; `PUT` Company approval)
  - `/users` (`GET`/`PUT`/`DELETE` Admin)

### 5. Inventory Management (`/api/inventory` & `/api/v1`)
- **Auth & Users:** `GET /health`, `POST /users/login`, `POST /users/register`, `GET /users/profile`, `POST /users/logout`, `GET /users`
- **Businesses:** `GET/POST /business`, `GET/PUT/PATCH/DELETE /business/:pk`
- **CRUD Modules** *(supporting both `/one/:pk`, `/create`, `/update/:pk`, `/delete/:pk` and RESTful `/:pk`)*:
  - `/categories`, `/items`, `/stocks`, `/suppliers`, `/transactions`

---

## Web Frontends

All static frontends are served directly by Express from `public/` with zero frontend build step required:

- **MedicPOS** (`http://localhost:3000/`): 12 pages covering Dashboard, Login, Billing/POS, Medicines, Inventory Batches, Returns, Purchase History, Reports, User Management, User Activity, Login History, and Unauthorized guard.
- **SaaSify** (`http://localhost:3000/saasify/`): 10 pages covering Landing, Login, Signup, Forgot Password, Dashboard, Analytics, Billing, Notifications, Profile, and Settings (Light & Dark mode).
- **LeaveFlow** (`http://localhost:3000/leave/`): 10 pages covering Portal Home, Login, Register, Role-Aware Dashboard, Leave Requests, FIFO Approval Queue, Employee Directory & History, Leave Types Policy Manager, Tabbed Analytics & CSV Export, and Profile (Light & Dark mode).

---

## Preserved Module Documentation & Assets

Original project documentation, architecture diagrams, screenshots, and licenses are preserved under [`docs/`](docs/):
- **MedicPOS:** [README](docs/medicpos/README.md) · [ER Diagram](docs/medicpos/diagrams/ER.png) · [System Architecture](docs/medicpos/diagrams/System-Archietecture.png)
- **SaaSify:** [README](docs/saasify/README.md) · Screenshots (`docs/saasify/screenshots/1.jpg`, `2.png`–`6.png`)
- **Employee Leave:** [README](docs/leave/README.md) · [API Documentation](docs/leave/API_DOCUMENTATION.md) · [LICENSE](docs/leave/LICENSE)
- **Procurement:** [README](docs/procurement/README.md)
- **Inventory:** [README](docs/inventory/README.md) · [LICENSE](docs/inventory/LICENSE)

---

## Project History Records (`PHR/`)

Every integration, migration, audit, and verification milestone is logged chronologically in [`PHR/`](PHR/) (`001` through `021`) and indexed in [`PHR/README.md`](PHR/README.md).

---

## Security & Secret Hygiene

- All sensitive files (`.env*`, certificates, keys, credential JSONs, service accounts, database dumps) are excluded via the root [`.gitignore`](.gitignore), while `package-lock.json` and `.env.example` remain tracked for reproducible builds.
- Every JWT across all 5 modules is governed by a single **Centralized JWT Controlling Center** ([`helpers/jwt-center.ts`](helpers/jwt-center.ts)) with strict issuer (`ecosystem-jwt-center`), six distinct per-scope signing keys (`medicpos`, `saasify`, `leave`, `procurement-access`, `procurement-refresh`, `inventory`), fail-fast production secret validation, unique `jti` IDs, durable MongoDB-backed revocation (`revoked_tokens` TTL collection + local cache), unified cookie controls, and admin-only runtime telemetry at `GET /api/jwt/status`.
- Demo account seeding is opt-in (`SEED_DEFAULT_USERS=true` + `SEED_DEFAULT_PASSWORD`), never uses hard-coded default passwords, and fails fast if enabled in production.
