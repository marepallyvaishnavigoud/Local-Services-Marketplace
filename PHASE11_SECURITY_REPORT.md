# Phase 11 – Security and Dependency Report

Date: 2026-12-26
Project: Local Services Marketplace

## Summary

PostgreSQL now uses encrypted TLS with strict certificate-chain and hostname verification, using the Supabase project root CA. A real query through the configured backend pool passed with verification enabled. No database schema changes or migrations were made.

The mobile dependency audit still reports three moderate findings in the Expo dependency graph. The installed `@expo/fingerprint` version requires `minimatch` 10.x, while the audited fixes require 11.x. npm’s suggested fix downgrades Expo to 52.0.49, so no incompatible override or Expo downgrade was applied. Those advisories remain unresolved.

## PostgreSQL TLS and certificate verification

Phase 10 recorded `SELF_SIGNED_CERT_IN_CHAIN` because the node-postgres client did not have the database provider’s root CA configured. The database is Supabase. Supabase documents downloading the project’s Server Root Certificate from Database Settings → SSL Configuration; the certificate distributed for this project is `backend/certs/prod-ca-2021.crt`.

`backend/src/config/db.js` now reads that certificate (or the path in `DATABASE_SSL_CA_CERT_PATH`) and constructs the PostgreSQL pool with `ssl.ca` and `rejectUnauthorized: true`. It also removes URL SSL parameters before passing the connection string to `pg`, because node-postgres documents that connection-string SSL options can replace the supplied `ssl` object. This retains encryption and verifies both the trusted chain and hostname. There is no configuration path that disables certificate verification.

Verification performed:

- A live `SELECT 1` through the application’s configured PostgreSQL pool returned successfully with strict verification enabled.
- All five database-backed backend suites completed against the configured database with the same strict TLS pool.
- No database credentials or certificate contents were printed in test output or added to documentation.

Certificate rotation remains an operational consideration: if Supabase changes its root CA, replace the bundled public CA with the provider’s current project CA and repeat the strict connectivity check.

## Mobile dependency advisories

Audit executed with `npm audit --omit=dev --json` from `mobile/`:

| Finding | Installed dependency chain | Status |
| --- | --- | --- |
| `GHSA-g3hv-75wg-m249` – potential denial of service via globparts amplification | `expo@58.1.5` → `@expo/fingerprint@0.22.0` → `minimatch@10.2.6` | Unresolved; fixed range starts at minimatch 11.0.1 |
| `GHSA-c859-jr93-m5j4` – `minimatch.escape()` output mismatch | Same chain | Unresolved; fixed range starts after minimatch 11.0.7 |

npm summarizes three moderate vulnerable nodes in this dependency chain (`minimatch`, `@expo/fingerprint`, and `expo`). The fingerprint package declares `minimatch: ^10.2.6`; its installed Expo SDK 58 version does not accept the fixed minimatch 11.x line. npm reports `expo@52.0.49` as its available automatic fix, which would downgrade the project’s Expo SDK. No package manifest or lockfile changes were made, and Expo remains at SDK 58.1.5.

Backend production dependency audit (`npm audit --omit=dev` from `backend/`) reported zero vulnerabilities.

## Security review

- JWT verification is restricted to HS256; the subject and customer/provider role are checked before setting the authenticated identity. JWT secrets must be configured and at least 32 characters.
- Role middleware enforces customer/provider access. Provider and customer services derive ownership from the authenticated token rather than trusting client-supplied owner IDs.
- Request validators use Zod and strict object shapes. Database queries use PostgreSQL parameters; dynamic provider profile update fields are selected from an allowlist.
- Authentication responses return safe user objects without password hashes. Error middleware logs error names/codes, not request bodies, SQL parameters, JWTs, or connection strings. The pool error handler logs only an error code.
- Root and backend ignore rules exclude `.env` and `.env.*` while allowing `.env.example`. `git check-ignore` confirmed `backend/.env` and `mobile/.env` are ignored. No environment file was modified.

## Regression and build results

| Command / check | Result |
| --- | --- |
| `npm run test:auth` | PASS – 13 checks |
| `npm run test:provider` | PASS – 10 checks |
| `npm run test:customer` | PASS – 20 checks |
| `npm run test:tracking` | PASS – 16 checks |
| `npm run test:reviews` | PASS – 18 checks |
| Backend regression total | PASS – 77 database-backed checks |
| `npm run lint` (runs `expo lint`) | PASS |
| `npx tsc --noEmit` | PASS under the existing configuration; this does not check JavaScript because `checkJs` is false |
| `npx tsc --noEmit --allowJs --checkJs --skipLibCheck` | FAIL – existing JavaScript type errors across the app, including implicit `any` parameters and component props. It also flags `src/components/ui.js` exporting `uiStyles = s` before `s` is initialized. This is consistent with the Phase 10 web SSR temporal-dead-zone error. Not changed in this security-only phase. |
| `npx expo export --platform android` | PASS – Android JS bundle exported |
| `npm audit --omit=dev` in backend | PASS – 0 vulnerabilities |
| `npm audit --omit=dev` in mobile | 3 moderate vulnerable nodes; see advisory status above |
| `npx @expo/agent-cli lint` and `typecheck` | Could not run: npm registry access returned `EACCES`; project-local Expo lint and TypeScript checks above passed instead |

The backend suites create temporary uniquely named accounts/requests and remove them after execution. The test scripts did not run migrations or make schema changes.

## Changes made

- Added `backend/certs/prod-ca-2021.crt`, the public Supabase root CA used for database verification.
- Updated `backend/src/config/db.js` to enforce strict CA-verified TLS and strip conflicting SSL URL options.
- Updated `backend/.env.example` with the CA path setting and a connection URI without a weaker SSL-mode query option.
- Updated `README.md` with the verified TLS setup and a link to this report.
- No mobile dependencies, application behavior, database schema, or data were changed.

## Remaining limitations

1. The two minimatch advisories remain unresolved until Expo’s supported dependency chain provides a compatible patched minimatch release. Do not apply npm’s forced Expo downgrade or an unverified major-version override.
2. The standalone Expo Agent CLI commands could not fetch from the npm registry in this environment. Expo lint and Android export passed. The configured TypeScript check passed but skips JavaScript; explicit JavaScript checking failed with existing diagnostics described above.
3. Phase 10 documented that interactive Android app workflows were not verified because the Expo Go first-run prompt prevented screen interaction. This Phase 11 work did not change mobile app code and did not repeat manual UI testing.
4. Supabase CA rotation requires updating the bundled CA file as described above.

## Reference documentation

- [Supabase: Connecting to Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase: SSL enforcement](https://supabase.com/docs/guides/platform/ssl-enforcement)
- [node-postgres: SSL](https://node-postgres.com/features/ssl)
- [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)
