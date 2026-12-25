# Local Services Marketplace

An end-to-end local services marketplace with a JavaScript Express API, PostgreSQL database, and React Native app built with Expo. Customers can find local providers and track jobs; providers can manage their business profiles and respond to requests.

## Problem statement

Finding and coordinating local services is fragmented. This project gives customers and providers a shared place to discover services, create and manage requests, track progress, and share reviews.

## Main features

- Customer and provider registration, login, JWT-protected APIs, and role-based access.
- Provider profiles, service categories, service areas, indicative prices, and availability.
- Customer provider discovery and filters, service requests, cancellation, and request history.
- Provider request decisions and status tracking with status history.
- Reviews for eligible completed requests, provider review lists, and rating summaries.
- Expo mobile workflows for customer and provider roles, with native token persistence through Expo SecureStore.

## Roles

- **Customer:** browse providers, view profiles and ratings, create and track service requests, cancel eligible requests, and review completed work.
- **Service provider:** manage a business profile and categories, set service areas/pricing/availability, handle incoming requests, and view ratings and reviews.

## Technology stack

- Mobile: JavaScript/JSX, React Native 0.88, Expo SDK 58, Expo Router, Axios, Expo SecureStore.
- Backend: JavaScript, Node.js, Express 5, Zod validation, JWT, bcrypt.
- Database: PostgreSQL with node-postgres (`pg`); Supabase is the configured provider.
- Validation: five database-backed backend regression suites, Expo lint, explicit JavaScript checks, and Android/web bundle exports.

## Architecture overview

```mermaid
flowchart LR
  C[Customer screens] -->|JSON + JWT| API[Express API]
  P[Provider screens] -->|JSON + JWT| API
  API --> AUTH[JWT and role middleware]
  AUTH --> SERVICES[Controllers and services]
  SERVICES -->|Parameterized SQL over verified TLS| DB[(PostgreSQL)]
  M[Expo SecureStore] --> C
  M --> P
```

The backend owns authorization, validation, persistence, request status transitions, and review eligibility. The mobile client calls the real API and does not use mock marketplace data.

## Project structure

```text
backend/
  certs/              Public Supabase CA used for strict TLS verification
  database/           PostgreSQL schema, seed data, and migrations
  scripts/            Five database-backed regression suites
  src/                Express routes, middleware, controllers, services, validators
mobile/
  assets/             Expo app icons and images
  src/api/            Axios client and API services
  src/app/            Expo Router customer, provider, and auth screens
  src/auth/           Session persistence and authentication state
docs/                 API reference
PHASE10_E2E_REPORT.md
PHASE11_SECURITY_REPORT.md
PHASE12_WEB_FIX_REPORT.md
```

The project uses JavaScript and JSX. The mobile TypeScript configuration is for tooling; the app was not converted to TypeScript.

## Backend setup (Phase 2)

The backend uses Node.js, Express, `pg` (node-postgres), `cors`, `helmet`, and `dotenv`. From the backend directory, install dependencies with `npm install`.

1. Copy `.env.example` to `.env` inside `backend/` and fill in your values. `PORT` selects the API port (default 5000), `DATABASE_URL` is your PostgreSQL connection string, `NODE_ENV` is typically `development` or `production`, and `CLIENT_ORIGIN` is a comma-separated list of allowed browser origins. Keep `.env` private; it is ignored by Git.
2. In Supabase, open the project’s database connection details and copy a PostgreSQL connection URI. Put it in `DATABASE_URL`, URL-encoding special characters in the password. Use the connection option appropriate for your environment (Supabase recommends its pooler for serverless clients). The backend uses encrypted PostgreSQL TLS and verifies the server certificate and hostname against Supabase’s `prod-ca-2021.crt` at `backend/certs/prod-ca-2021.crt`. Keep the default `DATABASE_SSL_CA_CERT_PATH=certs/prod-ca-2021.crt` in `backend/.env.example`, or set that variable to a trusted CA file path. Do not use `sslmode=require` as a substitute for certificate verification; the backend removes URL SSL parameters and explicitly enables strict CA verification.
3. Connect to that database using the Supabase SQL Editor or `psql`, then execute `backend/database/schema.sql` once to create the tables and indexes.
4. Execute `backend/database/seed.sql` to insert the eight categories. It is safe to run repeatedly.
5. Start the API from `backend/` with `npm run dev` for reloads or `npm start` for a regular start.
6. Check `http://localhost:5000/api/health` for the API status and `http://localhost:5000/api/health/db` for a real PostgreSQL connectivity check. The database endpoint returns HTTP 503 until `DATABASE_URL` is configured and reachable.

`CLIENT_ORIGIN` can contain multiple comma-separated origins, for example `http://localhost:8081,https://your-app.example`. Configure it in production to allow browser clients; with no origins configured, cross-origin browser access is allowed only outside production. Native requests without an Origin header are accepted.

See [PHASE11_SECURITY_REPORT.md](PHASE11_SECURITY_REPORT.md) for the PostgreSQL TLS investigation, dependency audit, security review, and regression results.

## Authentication and roles (Phase 3)

The API supports customer and provider accounts. Set `JWT_SECRET` to a private random value of at least 32 characters and optionally set `JWT_EXPIRES_IN` (defaults to `1d`) in `backend/.env`. For example, generate a secret locally with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. Do not commit or share the generated secret. The example file contains placeholders only.

### Register

`POST /api/auth/register` accepts a name, email, password, and role. Email is trimmed and lowercased. Passwords must be 8–72 characters (and at most 72 UTF-8 bytes). The role must be `customer` or `provider`. Provider registration creates a default provider profile in the same transaction.

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Asha Kumar",
  "email": "asha@example.com",
  "password": "change-this-password",
  "role": "customer"
}
```

Success returns HTTP `201` with a safe user object:

```json
{
  "success": true,
  "user": {
    "id": "user-uuid",
    "name": "Asha Kumar",
    "email": "asha@example.com",
    "role": "customer",
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

Invalid bodies return `400`; a duplicate email returns `409`. Password hashes are never included in API responses.

### Login and authenticated requests

`POST /api/auth/login` accepts `{ "email": "asha@example.com", "password": "change-this-password" }`. On success it returns HTTP `200`, a signed JWT, and the safe user object. Invalid credentials return the same generic `401` message.

```json
{
  "success": true,
  "token": "<jwt>",
  "user": {
    "id": "user-uuid",
    "name": "Asha Kumar",
    "email": "asha@example.com",
    "role": "customer",
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

Send the token on protected requests as `Authorization: Bearer <jwt>`. `GET /api/auth/me` verifies the token and fetches the current account from PostgreSQL. Missing or invalid/expired tokens return `401`. Role middleware is available for future routes as `requireRole('customer')` or `requireRole('provider')`; it returns `403` when a signed-in user has the wrong role. The role and user ID come from the verified token, never from request body fields.

`POST /api/auth/logout` requires a valid token and tells the client to discard it. JWTs are stateless, so this endpoint does not revoke a token already issued; it remains usable until expiration. Token revocation is not implemented.

### Verify authentication

From `backend/`, run `npm run test:auth`. This starts an in-process HTTP server and exercises registration, validation, duplicate email, login, protected access, role checks, and `/me` against the configured PostgreSQL database. It creates uniquely named test accounts and deletes those exact accounts when finished. If `JWT_SECRET` is absent, the test process uses a temporary random secret without writing it to `.env`; normal server login requires a configured secret.

Start the backend with `npm run dev` for reloads or `npm start` for a regular start. The authentication routes are `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, and `/api/auth/logout`.

## Provider management (Phase 4)

Apply the category migration once to an existing database from `backend/` with `npm run db:migrate:provider-categories`, or run `backend/database/migrations/002_provider_categories.sql` in the Supabase SQL Editor. New database installs also get this table from `backend/database/schema.sql`. The migration creates `provider_categories`, with foreign keys to provider users and categories and a unique `(provider_id, category_id)` constraint. Provider service areas continue to use the existing PostgreSQL `TEXT[]` column; indicative prices use the existing `NUMERIC(12,2)` column.

Every provider endpoint below requires a provider JWT. Send `Authorization: Bearer <jwt>` from `/api/auth/login`. Customer tokens receive `403`; absent or invalid tokens receive `401`. Provider IDs are taken from the verified token and are not accepted as targets in request bodies. Request bodies are validated with Zod.

### Create or complete a profile

`POST /api/provider/profile` accepts all profile fields. Phase 3 creates a default provider profile at registration, so this endpoint completes or replaces that provider's own profile and returns `200`.

```json
{
  "business_name": "Hyderabad Home Experts",
  "description": "Home repairs and maintenance.",
  "service_areas": ["Hyderabad", "Secunderabad"],
  "indicative_price": 450.50,
  "is_available": true
}
```

`GET /api/provider/profile` returns the current provider profile and selected categories. `PUT /api/provider/profile` updates one or more of `business_name`, `description`, `service_areas`, `indicative_price`, and `is_available`; for example:

```http
PUT /api/provider/profile
Authorization: Bearer <jwt>
Content-Type: application/json

{"service_areas":["Hyderabad","Secunderabad","Sangareddy"],"indicative_price":725.25}
```

The response includes `service_areas` as an array and `indicative_price` as a JSON number or `null`. Prices must be non-negative and have at most two decimal places. Service areas must be non-empty, unique strings, up to 100 characters each (maximum 50 areas).

### Categories and availability

`GET /api/provider/categories` returns the available categories and the provider's selected category IDs. Replace the selection with `PUT /api/provider/categories`:

```json
{"category_ids":["<category-uuid-1>","<category-uuid-2>"]}
```

An empty array clears the selection. Repeated IDs or IDs absent from the categories table are rejected. Selection changes run in a transaction.

`PUT /api/provider/availability` accepts `{ "is_available": true }` or `false` and returns the saved status.

### Provider dashboard

`GET /api/provider/dashboard` returns `profile` (including selected categories and service areas), `total_incoming_requests`, `pending_requests`, `accepted_requests`, `in_progress_requests`, `completed_requests`, and `rejected_requests`. Request totals are counted from `service_requests` for the authenticated provider.

### Provider API verification

After applying the migration, run `npm run test:provider` from `backend/`. It exercises profile creation/read/update, categories, service areas and price, availability, dashboard counts, customer and unauthenticated access, and an attempted cross-provider update against the configured PostgreSQL database. It creates uniquely named test accounts and removes those accounts at the end.

## Customer discovery and service requests (Phase 5)

Apply `backend/database/migrations/003_service_request_preferences.sql` to an existing database from `backend/` with `npm run db:migrate:service-requests`, or run that SQL file in Supabase. It adds `preferred_time` and `additional_notes` to `service_requests` and a price index. Existing request rows remain intact. New installs get these columns and index from `backend/database/schema.sql`.

All customer APIs require `Authorization: Bearer <jwt>` from `/api/auth/login` and a customer role. Unauthenticated requests return `401`; provider tokens return `403`.

### Categories and provider discovery

- `GET /api/customer/categories` returns the service categories.
- `GET /api/customer/providers` searches completed provider profiles. Supported query parameters are `search` (business name substring), `category_id`, `location` (case-insensitive exact service-area match), `min_price`, `max_price`, `availability` (`available` by default, `unavailable`, or `all`), `page` (default `1`), and `limit` (default `20`, maximum `50`). A profile counts as complete when it has a non-empty description, at least one service area, and at least one selected category.
- `GET /api/customer/providers/:providerId` returns one completed profile. It defaults to available providers; pass `?availability=all` or `?availability=unavailable` to inspect unavailable profiles.

Example search:

```http
GET /api/customer/providers?search=Home&category_id=<category-uuid>&location=Hyderabad&min_price=100&max_price=1000&availability=available&page=1&limit=20
Authorization: Bearer <jwt>
```

Provider results include `provider_id`, `business_name`, `description`, selected `categories`, `service_areas`, `indicative_price`, and `is_available`, along with pagination metadata.

```json
{
  "success": true,
  "providers": [{
    "provider_id": "<provider-uuid>",
    "business_name": "Hyderabad Home Experts",
    "description": "Home repairs and maintenance.",
    "categories": [{"id": "<category-uuid>", "name": "Plumbing", "description": "..."}],
    "service_areas": ["Hyderabad", "Secunderabad"],
    "indicative_price": 450.5,
    "is_available": true
  }],
  "pagination": {"page": 1, "limit": 20, "total": 1, "total_pages": 1}
}
```

### Create and manage requests

`POST /api/requests` creates a request as the authenticated customer. `provider_id` and `category_id` must be UUIDs; the provider must be available, offer that category, have a complete profile, and serve an area whose name appears in `service_address` (case-insensitive). `requested_date` must be a valid date that is not in the past. Description, address, date, provider, and category are required; preferred time and additional notes are optional.

```http
POST /api/requests
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "provider_id": "<provider-uuid>",
  "category_id": "<category-uuid>",
  "description": "Please repair a leaking kitchen tap.",
  "service_address": "12 Example Road, Hyderabad",
  "requested_date": "2027-01-15",
  "preferred_time": "10:30",
  "additional_notes": "Please call on arrival."
}
```

Successful creation returns `201`, status `pending`, provider and category details, and records the initial `pending` status in `status_history` within the same transaction.

```json
{
  "success": true,
  "request": {
    "id": "<request-uuid>",
    "provider_id": "<provider-uuid>",
    "category_id": "<category-uuid>",
    "description": "Please repair a leaking kitchen tap.",
    "service_address": "12 Example Road, Hyderabad",
    "requested_date": "2027-01-15",
    "preferred_time": "10:30:00",
    "additional_notes": "Please call on arrival.",
    "status": "pending",
    "provider": {"id": "<provider-uuid>", "business_name": "Hyderabad Home Experts"},
    "category": {"id": "<category-uuid>", "name": "Plumbing"}
  }
}
```

- `GET /api/requests/my-requests?page=1&limit=20` returns only the authenticated customer's requests.
- `GET /api/requests/:requestId` returns a request only to its owning customer; other customers receive `404`.
- `DELETE /api/requests/:requestId` cancels an owned pending request and records the status transition. Non-pending requests return `409`.

Invalid request data returns `400`, an unknown provider returns `404`, and unavailable providers or unsupported categories/service areas return `409` or `422` as appropriate.

### Phase 5 verification

From `backend/`, run `npm run test:customer`. Against the configured PostgreSQL database, the final run passed **20 customer/request checks**. Regression runs also passed all **13 authentication checks** (`npm run test:auth`) and **10 provider checks** (`npm run test:provider`). These scripts create uniquely named temporary data and remove it after the run.

## Provider request management and tracking (Phase 6)

Apply `backend/database/migrations/004_status_history_reason.sql` to an existing database from `backend/` with `npm run db:migrate:status-history`, or run that SQL in Supabase. It adds a nullable `reason` to `status_history` for rejection explanations. New installs get this field from `backend/database/schema.sql`. Existing status values are preserved.

All provider request endpoints require a provider JWT (`Authorization: Bearer <jwt>`). Providers can only view and update requests where `service_requests.provider_id` matches the authenticated user ID. A request belonging to another provider returns `404`. Customers receive `403` on provider request endpoints and missing tokens receive `401`.

### Incoming requests

- `GET /api/provider/requests?status=pending&category_id=<uuid>&requested_date=2027-01-15&page=1&limit=20` lists assigned requests with optional status, category, and requested-date filters. Pagination defaults to page `1`, limit `20`, with a maximum limit of `50`.
- `GET /api/provider/requests/:requestId` returns one assigned request.

Each result includes request details, category, customer name and email, current status, creation/update timestamps, and status history. Customer contact details are only returned to the provider assigned to that request.

### Status workflow

`PATCH /api/provider/requests/:requestId/accept` accepts a pending request. `PATCH /api/provider/requests/:requestId/reject` rejects a pending request and optionally accepts `{ "reason": "Outside the service area" }`. `PATCH /api/provider/requests/:requestId/status` advances service progress:

```http
PATCH /api/provider/requests/<request-uuid>/status
Authorization: Bearer <jwt>
Content-Type: application/json

{"status":"in_progress"}
```

The allowed provider transitions are `pending → accepted`, `pending → rejected`, `accepted → in_progress`, and `in_progress → completed`. Other transitions return `409`. Each successful transition updates the request and inserts a `status_history` row in one transaction. Failed transitions add no history row. A rejection reason is stored in `status_history.reason` and appears in request history.

Successful status updates return the updated request, including its ordered history:

```json
{
  "success": true,
  "request": {
    "id": "<request-uuid>",
    "status": "rejected",
    "customer": {"id": "<customer-uuid>", "name": "Customer Name", "email": "customer@example.com"},
    "status_history": [
      {"old_status": "pending", "new_status": "rejected", "reason": "Outside the service area", "changed_at": "2026-12-25T10:00:00.000Z"}
    ]
  }
}
```

Customer endpoints `GET /api/requests/my-requests` and `GET /api/requests/:requestId` include current status, `updated_at`, and ordered `status_history` entries (`old_status`, `new_status`, `reason`, `changed_at`). They remain scoped to the authenticated customer.

### Phase 6 verification

From `backend/`, run `npm run test:tracking`. The final database-backed run passed **16 request tracking checks**. The full regression run also passed **13 authentication**, **10 provider**, and **20 customer/request checks** (`npm run test:auth`, `npm run test:provider`, and `npm run test:customer`). Test scripts remove their uniquely named temporary users and requests after completion.



## Mobile application

The Expo SDK 58 customer and provider client lives in [mobile/](mobile/). See [mobile/README.md](mobile/README.md) for API configuration and run commands.


## Security and dependency status

Backend and mobile environment files are ignored by Git; safe `.env.example` templates are included. PostgreSQL uses encrypted TLS with strict certificate and hostname verification against the public Supabase CA at `backend/certs/prod-ca-2021.crt`. The backend uses parameterized SQL, Zod request validation, JWT verification, and role/ownership checks.

The backend production dependency audit reported zero vulnerabilities. The mobile audit reported three moderate vulnerable dependency nodes associated with two `minimatch` advisories in the Expo SDK 58 dependency chain. The compatible patched `minimatch` version is outside the installed fingerprint package range, and npm's suggested automatic fix downgrades Expo; no downgrade or forced override was made. See [PHASE11_SECURITY_REPORT.md](PHASE11_SECURITY_REPORT.md) for details.


## Phase 10 test report

See [PHASE10_E2E_REPORT.md](PHASE10_E2E_REPORT.md) for the final test results and the mobile flows that still need interactive verification.

## API documentation

See [docs/API.md](docs/API.md) for the route inventory and authorization requirements. The existing phase sections above also document request examples and behavior. The route implementations are in `backend/src/routes/`.

## Testing status

Latest recorded validation (Phase 12): all five database-backed backend suites passed (77 checks total), Expo lint passed, and Android and web bundle exports passed. Explicit JavaScript checking still reports 269 existing diagnostics; the Phase 12 report records the details. Bundle exports do not count as interactive mobile workflow tests.

Run backend tests from `backend/`:

```powershell
npm run test:auth
npm run test:provider
npm run test:customer
npm run test:tracking
npm run test:reviews
```

Run mobile checks from `mobile/`:

```powershell
npm run lint
npx tsc --noEmit --allowJs --checkJs --skipLibCheck
npx expo export --platform android
npx expo export --platform web --no-minify
```

The JavaScript checking command currently exits with diagnostics; consult [PHASE12_WEB_FIX_REPORT.md](PHASE12_WEB_FIX_REPORT.md). Do not interpret the passing exports as a passing typecheck.

## Screenshots

Screenshots have not been added yet. Add real customer and provider screenshots under `screenshots/` and link them here before presenting UI captures as evidence.

## Documentation and phase reports

- Database schema: [`backend/database/schema.sql`](backend/database/schema.sql); no ER diagram is currently included.
- API reference: [`docs/API.md`](docs/API.md); no Postman collection or OpenAPI document is currently included.
- Testing report: [PHASE10_E2E_REPORT.md](PHASE10_E2E_REPORT.md) and latest validation in [PHASE12_WEB_FIX_REPORT.md](PHASE12_WEB_FIX_REPORT.md).
- Security report: [PHASE11_SECURITY_REPORT.md](PHASE11_SECURITY_REPORT.md).
- Phase completion documentation for phases 10–12 is included. Separate reports for phases 1–9 are not present; feature documentation for several of those phases remains in this README.

## Future enhancements

- Add an ER diagram and a generated OpenAPI specification or Postman collection.
- Add automated JavaScript types through JSDoc and resolve the remaining explicit JavaScript diagnostics.
- Add interactive Android and web workflow tests and publish reviewed screenshots.
- Revisit the mobile `minimatch` advisories when Expo provides a compatible patched dependency chain.

## Author and GitHub

- Author: **[Add your name]**
- GitHub: **[Add your GitHub profile or repository URL]**

Replace these placeholders with your public author information before submission. No GitHub remote is configured and this project has not been pushed.
