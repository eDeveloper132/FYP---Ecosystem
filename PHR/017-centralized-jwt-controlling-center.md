# PHR 017: Remove Scattered JWT Helpers & Create Centralized JWT Controlling Center

- **Date:** 2026-12-14
- **Request:** Remove all JWT's and create a centralized JWT Controlling Center.
- **Status:** Completed

## 1. Centralized JWT Controlling Center (`helpers/jwt-center.ts`)
Replaced 5 duplicated per-module JWT helper files with a single, strongly typed **Centralized JWT Controlling Center** (`jwtCenter` in `helpers/jwt-center.ts`) governing all 6 token scopes across the entire ecosystem:

| Scope | Secret Source | Default TTL | Cookie Name |
|---|---|---|---|
| `medicpos` | `env.jwtSecret` | 24h (`jwtExpiresInSeconds`) | `auth_token` |
| `saasify` | `env.jwtSecret` | 7d (`saasifyJwtExpiresInSeconds`) | `env.saasifyCookieName` (`saasify_token`) |
| `leave` | `env.jwtSecret` | 24h (`jwtExpiresInSeconds`) | — |
| `procurement-access` | `env.procurementAccessSecret` | 10m (`procurementAccessTtlSeconds`) | — |
| `procurement-refresh` | `env.procurementRefreshSecret` | 24h (`procurementRefreshTtlSeconds`) | `jwt` |
| `inventory` | `env.jwtSecret` | 24h (`jwtExpiresInSeconds`) | — |

### Capabilities Unified in `jwtCenter`
- **`sign(scope, claims)`**: Single HS256 cryptographic engine (`node:crypto`) adding `scope`, `iss: 'ecosystem-jwt-center'`, unique `jti` (`randomUUID()`), `iat`, and `exp`.
- **`verify(scope, token)`**: Constant-time HMAC verification (`timingSafeEqual`), strict `scope` & `iss` isolation (tokens from one module cannot authenticate another), expiration check, and centralized revocation check.
- **`revoke(token)` / `isRevoked(token)`**: Single bounded revocation registry keyed by `jti` with automatic expired-entry pruning—now enforced uniformly on logout across all 5 modules (MedicPOS, SaaSify, LeaveFlow, Procurement, Inventory).
- **`extractFromRequest(req, options)`**: Unified extraction from `Bearer`, `Token` (DRF), or HttpOnly cookies.
- **`setCookie(res, scope, token)` / `clearCookie(res, scope)`**: Unified HttpOnly cookie management.
- **`getStats()`**: Safe runtime telemetry exposed at `GET /api/jwt/status` and embedded in `GET /api/health` (zero secrets exposed).

## 2. Files Removed (5 Legacy JWT Helpers)
- `helpers/jwt.helper.ts`
- `helpers/saasify-jwt.helper.ts`
- `helpers/leave-jwt.helper.ts`
- `helpers/procurement-jwt.helper.ts`
- `helpers/inventory-jwt.helper.ts`

## 3. Files Rewired (13 Files)
- Middlewares: `middlewares/auth.middleware.ts`, `middlewares/saasify-auth.middleware.ts`, `middlewares/leave-auth.middleware.ts`, `middlewares/procurement-auth.middleware.ts`, `middlewares/inventory-auth.middleware.ts`
- Controllers: `controllers/auth.controller.ts`, `controllers/saasify/auth.controller.ts`, `controllers/saasify/profile.controller.ts`, `controllers/leave/auth.controller.ts`, `controllers/procurement/auth.controller.ts`, `controllers/inventory/auth.controller.ts`
- Routes & Docs: `routes/index.ts` (added `GET /api/jwt/status` + `jwtCenter` telemetry in `/api/health`), `README.md`

## 4. Verification
- Zero remaining imports of `*-jwt.helper.js` across the entire codebase.
- `tsc --noEmit`: Passed with exit code `0` (0 TypeScript errors).
- Live smoke tests passed **8/8** assertions:
  - `ALL_6_SCOPES_VERIFY: true`
  - `CROSS_SCOPE_BLOCKED: true`
  - `REVOKE_WORKS: true`
  - `JWT_STATUS_200: true`
  - `PROC_ME_200: true`
  - `PROC_CROSS_SCOPE_403: true`
  - `SAASIFY_ME_OK: true`
  - `SAASIFY_REVOKED_NULL: true`
