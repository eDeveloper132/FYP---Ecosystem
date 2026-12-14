# PHR 006 — Configure SaaSify-Dashboard-Subscription-Management Backend in Base Project

- **Date & Time:** 2026-12-14 13:05 (+05:00)
- **Request:** Configure `SaaSify-Dashboard-Subscription-Management` backend in the base project.

## Audit of Original SaaSify Backend

Inspected `SaaSify-Dashboard-Subscription-Management/backend/src` (10 files) and verified all API calls in `SaaSify-Dashboard-Subscription-Management/frontend/src`:
- `GET /health`
- `GET /api/csrf/token` (double-submit `csrf_token` cookie + `x-csrf-token` header)
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/auth/oauth/:provider/start`, `GET /api/auth/oauth/:provider/callback`
- `GET /api/profile/me`, `PUT /api/profile/me`, `PUT /api/profile/me/password`, `DELETE /api/profile/me`
- `GET /api/protected/user`, `GET /api/protected/admin`, `GET /api/protected/manager`
- Security middleware: security headers, global rate limit (300/15m), login rate limit (10/15m), `Cache-Control: no-store`.

## Work Completed

### 1. Model & Config Updates
- **`config/env.ts`**: Added `MONGO_URL` fallback, `saasifyJwtExpiresInSeconds` (7d), `saasifyCookieName` (`COOKIE_NAME` / `saasify_token`), and `corsOrigin`.
- **`models/saasify/User.ts`**: Switched `bcryptjs` import to `bcrypt` (already installed in base `node_modules`) so the existing Mongoose schema compiles and runs with zero extra installs.
- **`tsconfig.json`**: Added `"models/saasify/**/*.ts"` to `include`.

### 2. Types, Helpers & Middlewares
- **`types/saasify.types.ts`**: `SAASIFY_ROLES`, `SaasifyJwtPayload`, `SaasifyAuthRequest`.
- **`helpers/saasify-jwt.helper.ts`**: Native `node:crypto` HS256 JWT signing/verification and `httpOnly` cookie helpers (`setSaasifyAuthCookie`, `clearSaasifyAuthCookie`).
- **`helpers/saasify-validation.helper.ts`**: Native TypeScript validators for SaaSify signup/login payloads (`email`, `password >= 8`, `name >= 2`, `role`).
- **`middlewares/saasify-auth.middleware.ts`**: `requireSaasifyAuth` (supports `saasify_token` cookie or Bearer token) and `requireSaasifyRole`.
- **`middlewares/saasify-csrf.middleware.ts`**: `issueCsrfToken` and `requireCsrf` (double-submit cookie verification).
- **`middlewares/saasify-security.middleware.ts`**: `securityHeaders`, `globalRateLimit`, `loginRateLimit`, and `noCache`.

### 3. Controllers & Routes
- **Controllers (`controllers/saasify/`):**
  - `auth.controller.ts` (`signup`, `login`, `logout`, `me`, `oauthNotImplemented`)
  - `profile.controller.ts` (`getProfile`, `updateProfile`, `changePassword`, `deleteAccount`)
  - `protected.controller.ts` (`userAccess`, `adminAccess`, `managerAccess`)
- **Routes (`routes/saasify/`):**
  - `auth.routes.ts`, `csrf.routes.ts`, `profile.routes.ts`, `protected.routes.ts`, `index.ts`
- **Unified Integration (`routes/auth.routes.ts`, `routes/index.ts`, `index.ts`):**
  - Mounted SaaSify under `/api/saasify/*` **and** kept direct SaaSify frontend paths (`/api/csrf`, `/api/profile`, `/api/protected`, `/api/auth/signup`, `/api/auth/me`, `/api/auth/oauth/*`, plus `GET /health`) active so the SaaSify frontend works without URL changes.
  - Made `POST /api/auth/login` and `POST /api/auth/logout` coexist seamlessly between MedicPOS (`username` / Bearer JWT) and SaaSify (`email` / `saasify_token` cookie).
  - Applied `trust proxy`, `securityHeaders`, and `globalRateLimit` in `index.ts`.

## Files Created / Modified

- **Created:** `types/saasify.types.ts`, `helpers/saasify-jwt.helper.ts`, `helpers/saasify-validation.helper.ts`, `middlewares/saasify-auth.middleware.ts`, `middlewares/saasify-csrf.middleware.ts`, `middlewares/saasify-security.middleware.ts`, `controllers/saasify/auth.controller.ts`, `controllers/saasify/profile.controller.ts`, `controllers/saasify/protected.controller.ts`, `routes/saasify/auth.routes.ts`, `routes/saasify/csrf.routes.ts`, `routes/saasify/profile.routes.ts`, `routes/saasify/protected.routes.ts`, `routes/saasify/index.ts`, `PHR/006-configure-saasify-backend.md`
- **Modified:** `config/env.ts`, `models/saasify/User.ts`, `routes/auth.routes.ts`, `routes/index.ts`, `index.ts`, `tsconfig.json`

## Verification

- `tsc` build passed with 0 errors across all MedicPOS + SaaSify TypeScript modules.
- Live Express smoke test verified: `GET /health` (`200`), `GET /api/saasify/health` (`200`), `GET /api/csrf/token` (`200`, 64-hex token), `GET /api/auth/me` (anonymous `null` & authenticated `admin`), `GET /api/protected/admin` (`200` for admin, `403` for user), `GET /api/profile/me` (`401` unauthenticated), `POST /api/auth/signup` validation (`400`), `GET /api/auth/oauth/google/start` (`501`), `POST /api/auth/logout` (`204`), and MedicPOS `GET /api/pharmacist/medicines` (`401`).
