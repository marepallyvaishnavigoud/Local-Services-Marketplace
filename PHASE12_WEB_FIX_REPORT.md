# Phase 12 – Expo Web Export and JavaScript Runtime Fix

Date: 2026-12-26  
Project: Local Services Marketplace

## Root cause

`mobile/src/app/_layout.js` imports `Loading` from `mobile/src/components/ui.js`. That shared module also exports `uiStyles` for several customer and provider screens. In `ui.js`, `export const uiStyles = s` appeared before `const s = StyleSheet.create(...)`. ES module bindings do not make a `const` available before its initializer runs, so evaluating the module accessed `s` in its temporal dead zone. This produced `Cannot access 's' before initialization` during Expo Router server rendering.

The import path was checked: `_layout.js` imports the session module and UI module; session imports API services and the API client; services import the API client; UI imports React Native and safe-area modules. None of these imports point back to the layout or shared UI module, so no circular dependency caused this exception.

## Changes made

- `mobile/src/components/ui.js`: moved `export const uiStyles = s` below the `StyleSheet.create(...)` initialization. UI style values and exports are unchanged; the module now initializes `s` before reading it.
- Added this report.

No route, screen, navigation, API, authentication, SecureStore, Expo SDK, backend, TLS configuration, or database schema changes were made.

## Validation results

| Command | Result |
| --- | --- |
| `npm run lint` in `mobile/` | PASS (`expo lint`) |
| `npx tsc --noEmit --allowJs --checkJs --skipLibCheck` in `mobile/` | FAIL – 269 existing diagnostics remain. The `ui.js` use-before-initialization diagnostic is gone. Most remaining diagnostics concern untyped JS API/context data, inferred empty-array state, and component prop inference. |
| `npx expo export --platform android` in `mobile/` | PASS – Android JS bundle exported |
| `npx expo export --platform web --no-minify` in `mobile/` | PASS – web bundle and server-rendered routes exported; prior temporal-dead-zone error did not recur |
| `npm run test:auth` in `backend/` | PASS – 13 checks |
| `npm run test:provider` in `backend/` | PASS – 10 checks |
| `npm run test:customer` in `backend/` | PASS – 20 checks |
| `npm run test:tracking` in `backend/` | PASS – 16 checks |
| `npm run test:reviews` in `backend/` | PASS – 18 checks |
| Backend regression total | PASS – 77 database-backed checks |

The backend tests used the existing configured PostgreSQL connection and completed without migrations. Temporary test data was removed by the test suites.

## Remaining issues

1. Explicit JavaScript checking still reports 269 diagnostics in existing application files. The previous `ui.js` initialization diagnostic is fixed, but API/context and component/state typing issues remain. Expo lint and both platform bundle exports pass.
2. Bundle export validates compilation and route server rendering. It does not replace interactive browser or Android device testing; no manual UI workflow testing was performed in Phase 12.
