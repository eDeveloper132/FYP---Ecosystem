# PHR 001 — Add Ecosystem Secret File Names to `.gitignore`

- **Date & Time:** 2026-12-14 01:00 (+05:00)
- **Request:** Add all possible secret file names in `.gitignore` that exist in this ecosystem.

## Ecosystem Audit

Scanned the root workspace and all subprojects (single root Git repository at `e:\Ecosystem - FYP`):

| Project | Tech Stack | Existing Secret / Template Files Found |
| --- | --- | --- |
| Root (`e:\Ecosystem - FYP`) | Node.js / Express / TypeScript (`dotenv`) | `.env` |
| `employee-leave-management-api` | PHP / Laravel (Sanctum, Composer, Vite) | `.env.example` (template — must stay tracked) |
| `Inventory_management_system` | Python / Django + Docker Compose | `docker-compose.yml` (`env_file: ./.env`) |
| `MedicPOS` | Java / Spring Boot (Maven, JWT) + Angular + Render/Railway/Vercel | `src/main/resources/ca.pem` |
| `Procurement-System-ServerSide` | Node.js / Express / Mongoose (`dotenv`) | Loads `.env` (`DATABASE_URI`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`) |
| `SaaSify-Dashboard-Subscription-Management` | Node.js / TypeScript backend (`dotenv`) + Next.js frontend | Loads `.env` (`MONGO_URL`, `JWT_SECRET`, `NEXT_PUBLIC_API_BASE_URL`); backend had no `.gitignore` |

## Work Completed

Updated root `.gitignore` (`e:\Ecosystem - FYP\.gitignore`) while preserving existing entries (`node_modules`, `package-lock.json`) and adding organized secret-file patterns for every stack in the ecosystem:

1. **Environment & Dotenv files:** `.env`, `.env.*`, `*.env`, `.env.local`, `.env.development*`, `.env.test*`, `.env.testing`, `.env.staging*`, `.env.production*`, `.env.backup`, `.env.override`, `.env.keys`, `.env.vault`, `.env.encrypted`, `.env.*.encrypted`, `.envrc`, with explicit negations (`!.env.example`, `!.env.sample`, `!.env.template`, and `**/` equivalents) so example templates remain tracked.
2. **Certificates, Private Keys & Java Keystores:** `*.pem`, `*.key`, `*.crt`, `*.cer`, `*.der`, `*.p8`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.truststore`, `*.ppk`, SSH keys (`id_rsa*`, `id_ed25519*`, `id_dsa`, `id_ecdsa`), and Laravel OAuth keys (`oauth-private.key`, `oauth-public.key`).
3. **Spring Boot & Angular (`MedicPOS`):** `application-{local,dev,prod,production,secret,secrets}.{yml,yaml,properties}`, `bootstrap-local.{yml,yaml,properties}`, and `environment.{local,secret,secrets}.ts`.
4. **Django & Python (`Inventory_management_system`):** `local_settings.py`, `settings_local.py`, `secret_settings.py`, `secrets.py`, `secret.py`, `docker-compose.override.{yml,yaml}`.
5. **Laravel / PHP (`employee-leave-management-api`):** `auth.json`, `storage/*.key`, `Homestead.json`, `Homestead.yaml`.
6. **Node.js / Express Local Configs:** `config/local.json`, `config/local-*.json`, `config/secrets.json`, `config/secret.json`.
7. **Generic Secrets, Credentials, Tokens & Cloud Auth:** `secret.*`, `secrets.*`, `*.secret*`, `credentials.*`, `.credentials`, `*.credentials`, `serviceAccountKey.json`, `service-account*.json`, `firebase-adminsdk*.json`, `google-services.json`, `GoogleService-Info.plist`, `client_secret*.json`, `oauth*.json`, `tokens.json`, `token.json`, `.token`, `*.token`, `api_keys.json`, `apikeys.json`, `api-keys.json`, `.htpasswd`, `.netrc`, `.pgpass`, `.my.cnf`, `.npmrc`, `.pypirc`, `.aws/`, `.vercel`, `.railway`, `.firebase/`, `.gcloud/`.
8. **Local SQLite Databases:** `db.sqlite3`, `db.sqlite3-journal`, `*.sqlite`, `*.sqlite3`.

## Files Created / Modified

- **Modified:** `.gitignore`
- **Created:** `PHR/001-add-secret-files-to-gitignore.md`

## Verification

- Ran `git check-ignore -v` against real and representative secret/non-secret paths across all subprojects:
  - Confirmed `.env`, `MedicPOS/src/main/resources/ca.pem`, `SaaSify-Dashboard-Subscription-Management/backend/.env`, `MedicPOS/src/main/resources/application-prod.yml`, `Inventory_management_system/local_settings.py`, `employee-leave-management-api/auth.json`, `employee-leave-management-api/storage/oauth-private.key`, and `Procurement-System-ServerSide/secrets.json` are ignored.
  - Confirmed `employee-leave-management-api/.env.example`, `MedicPOS/src/main/resources/application.yml`, `MedicPOS/frontend/src/environments/environment.ts`, `Inventory_management_system/inventory_management_project/settings.py`, and `SaaSify-Dashboard-Subscription-Management/backend/src/config/env.ts` remain tracked/unignored.
- Ran `git status --ignored --untracked-files=all -s` (excluding `node_modules` and `package-lock.json`) and verified only `.env` and `MedicPOS/src/main/resources/ca.pem` are ignored among currently existing files, with zero false positives.
