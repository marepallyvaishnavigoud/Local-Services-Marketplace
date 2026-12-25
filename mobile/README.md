# Local Services Marketplace mobile app

React Native application using JavaScript, Expo SDK 58, and Expo Router. Customer and provider roles use the existing Express API.

## Configure the API

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` for the device:

- Android emulator: `http://10.0.2.2:5000/api`
- iOS simulator: `http://localhost:5000/api`
- Physical device: `http://<computer-LAN-IP>:5000/api` (the backend must be reachable from the device)

Do not commit `.env`. It is ignored by Git. The example file contains a local development URL only.

## Run the app

From `backend/`, configure `backend/.env`, then run `npm start`. From `mobile/`, run `npx expo start` and select Android, iOS, or web. Expo scripts in `mobile/package.json` also include `npm run android`, `npm run ios`, and `npm run web`.

## Authentication and screens

Native JWTs are stored using Expo SecureStore; the web client uses browser local storage. Axios adds the bearer token to authenticated API calls. Customer and provider screens are grouped by role in Expo Router.

- Customer: Home, Explore, Requests, Account, provider profile/reviews, request form, and request tracking.
- Provider: Overview, incoming Requests, Reviews, and Profile with categories, service areas, price, and availability.

Requests, reviews, categories, provider details, and dashboard values come from the backend; the app does not use mock marketplace data.

## Latest automated checks

The Phase 12 validation was run from `mobile/`:

- `npm run lint` — passed.
- `npx tsc --noEmit --allowJs --checkJs --skipLibCheck` — failed with 269 existing diagnostics; see the root `PHASE12_WEB_FIX_REPORT.md`.
- `npx expo export --platform android` — passed.
- `npx expo export --platform web --no-minify` — passed after fixing the shared UI module initialization order.

All five backend database-backed regression suites passed in the Phase 12 run (77 checks total). These are API/database tests and do not prove interactive Android or web screen workflows. See the root Phase 10–12 reports for detailed coverage and limitations.
