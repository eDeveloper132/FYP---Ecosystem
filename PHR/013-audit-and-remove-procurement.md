# PHR 013: Audit & Remove `Procurement-System-ServerSide`

- **Date:** 2026-12-14
- **Request:** Inspect `Procurement-System-ServerSide` and check what is left to copy vs. what is done; once everything is converted and copied into the base project, delete `Procurement-System-ServerSide`.
- **Status:** Completed

## 1. File-by-File Parity Audit

### Already Converted & Done in Base Project
| Original (`Procurement-System-ServerSide/`) | Ported Location in Base Project | Status |
|---|---|---|
| `config/roles_list.js` | `types/procurement.types.ts` (`PROCUREMENT_ROLES`) | Done |
| `config/dbConn.js` | `config/db.ts` & `config/env.ts` (`DATABASE_URI` fallback) | Done |
| `config/allowedOrigins.js`, `config/corsOptions.js`, `middleware/credentials.js` | Unified `cors({ origin: true, credentials: true })` in `index.ts` | Done |
| `middleware/verifyJWT.js`, `middleware/verifyRoles.js` | `middlewares/procurement-auth.middleware.ts` & `helpers/procurement-jwt.helper.ts` | Done |
| `middleware/errorHandler.js` | Unified `middlewares/error.middleware.ts` | Done |
| `controllers/authController.js`, `registerController.js`, `refreshTokenController.js`, `logoutController.js` | `controllers/procurement/auth.controller.ts` | Done |
| `controllers/employeesController.js` | `controllers/procurement/employees.controller.ts` | Done |
| `controllers/itemController.js` | `controllers/procurement/items.controller.ts` | Done |
| `controllers/itemRequestsController.js` | `controllers/procurement/item-requests.controller.ts` | Done |
| `controllers/purchasedItemsController.js` | `controllers/procurement/purchased-items.controller.ts` | Done |
| `controllers/usersController.js` | `controllers/procurement/users.controller.ts` | Done |
| `routes/{auth,register,refresh,logout}.js` & `routes/api/{employees,items,itemRequests,purchasedItems,users}.js` | `routes/procurement/index.ts` (mounted at `/api/procurement/*` in `routes/index.ts`) | Done |
| `server.js` | Unified `index.ts` + `config/seed-procurement.ts` | Done |
| Mongoose Models | `models/procurement/{User,Employee,Item,ItemRequest,PurchasedItem,index}.ts` | Done |

### Copied During This Audit
| Original | Destination |
|---|---|
| `Procurement-System-ServerSide/README.md` | `docs/procurement/README.md` |

### Obsolete Boilerplate / Tutorial Leftovers (Discarded)
- `.gitignore` (superseded by root `.gitignore`)
- `middleware/logEvents.js` (flat-file request log using `date-fns`/`uuid`, replaced by base app logging)
- `routes/root.js`, `views/index.html` (`<h1>Index</h1>`), `views/404.html`, `public/css/style.css`, `public/img/img1.jpg`, `public/text/data.txt` (`Just some random text.`)

## 2. Cleanup & Removal
- Deleted `e:\Ecosystem - FYP\Procurement-System-ServerSide\` (`Test-Path` confirmed `False`).
- Removed `"Procurement-System-ServerSide"` from `tsconfig.json` `exclude`.

## 3. Verification
- `tsc --noEmit`: Passed with exit code `0` (0 TypeScript errors).
