# Local Services Marketplace

A full-stack local services marketplace built with a Node.js/Express REST API, PostgreSQL database, and a React Native mobile application using Expo SDK 58. Customers discover and book local service providers; providers manage their business profiles and fulfil service requests.

**Author:** Vaishnavi
**GitHub:** [marepallyvaishnavigoud](https://github.com/marepallyvaishnavigoud)
**Repository:** [Local-Services-Marketplace](https://github.com/marepallyvaishnavigoud/Local-Services-Marketplace)

---

## Problem statement

Finding and coordinating local services is fragmented across phone calls, social media, and word of mouth. There is no shared platform where customers can discover vetted local providers, track the progress of a job, and leave a verified review. This project provides that shared place: a mobile-first marketplace where customers and providers interact through a single, secure API.

---

## Project objectives

- Provide role-based registration and JWT-authenticated access for customers and service providers.
- Allow customers to discover providers by category, location, price, and availability.
- Allow customers to create, track, and cancel service requests.
- Allow providers to manage their business profile, service categories, pricing, and availability.
- Allow providers to accept, reject, and progress requests through a defined status workflow.
- Record a full status history for every request transition.
- Allow customers to review completed work; expose provider rating summaries.
- Secure all data with parameterized SQL, Zod validation, verified TLS, and ownership checks.

---

## Customer features

- Register and log in with a customer account.
- Browse service categories.
- Search and filter providers by business name, category, location, price range, and availability.
- View a provider's full profile, categories, service areas, indicative price, and rating summary.
- Create a service request with a description, address, date, preferred time, and notes.
- Track request status and view the full status history.
- Cancel a pending request.
- Review a completed request with a 1–5 star rating and optional comment.
- View all reviews for a provider.

---

## Service provider features

- Register and log in with a provider account.
- Create and update a business profile: name, description, service areas, indicative price, and availability.
- Select service categories from the shared category list.
- Toggle availability on or off.
- View a dashboard with profile details and request counts by status.
- List and filter incoming service requests by status, category, and date.
- Accept or reject pending requests (with an optional rejection reason).
- Advance accepted requests through `in_progress` to `completed`.
- View customer contact details for assigned requests.
- View ratings and reviews for their own profile.

---

## Technology stack

| Layer | Technology |
|---|---|
| Mobile | JavaScript/JSX, React Native 0.88, Expo SDK 58, Expo Router, Axios, Expo SecureStore |
| Backend | JavaScript, Node.js, Express 5, Zod validation, JWT (`jsonwebtoken`), bcrypt (`bcryptjs`) |
| Database | PostgreSQL; Supabase is the configured provider |
| DB client | `pg` (node-postgres) with strict TLS certificate verification |
| Security | `helmet`, `cors`, parameterized SQL, role middleware, ownership checks |
| Dev tooling | `nodemon`, Expo CLI, ESLint (`eslint-config-expo`), TypeScript (tooling only) |

---

## System architecture

```mermaid
flowchart LR
  C[Customer screens] -->|JSON + JWT| API[Express API]
  P[Provider screens] -->|JSON + JWT| API
  API --> AUTH[JWT and role middleware]
  AUTH --> SERVICES[Controllers and services]
  SERVICES -->|Parameterized SQL over verified TLS| DB[(PostgreSQL / Supabase)]
  M[Expo SecureStore] --> C
  M --> P
```

- The backend owns all authorization, validation, persistence, status transitions, and review eligibility.
- The mobile client calls the real API; it does not use mock data.
- PostgreSQL TLS is verified against the public Supabase CA certificate (`backend/certs/prod-ca-2021.crt`).
- CORS is configured via `CLIENT_ORIGIN`; native mobile requests (no `Origin` header) are always accepted.

---

## Project folder structure

```text
LocalServicesMarketplace/
├── backend/
│   ├── certs/                        Public Supabase CA for strict TLS verification
│   │   └── prod-ca-2021.crt
│   ├── database/
│   │   ├── migrations/               Incremental schema migrations (002–004)
│   │   ├── schema.sql                Full database schema (tables, constraints, indexes)
│   │   └── seed.sql                  Eight service categories seed
│   ├── scripts/                      Database-backed regression suites and migration runners
│   │   ├── test-auth.js
│   │   ├── test-provider.js
│   │   ├── test-customer.js
│   │   ├── test-request-tracking.js
│   │   └── test-reviews.js
│   ├── src/
│   │   ├── config/db.js              PostgreSQL pool with verified TLS
│   │   ├── controllers/              Route handler functions
│   │   ├── middleware/               JWT auth, role, and error middleware
│   │   ├── routes/                   Express route definitions
│   │   ├── services/                 Business logic and SQL queries
│   │   ├── validators/               Zod request schemas
│   │   ├── app.js                    Express app setup and route mounting
│   │   └── server.js                 HTTP server entry point
│   ├── .env.example                  Safe environment variable template
│   └── package.json
├── mobile/
│   ├── assets/                       App icons and images
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.js             Axios instance, token storage, interceptor
│   │   │   └── services.js           API call functions
│   │   ├── app/
│   │   │   ├── (auth)/               Login and register screens
│   │   │   ├── (customer)/           Customer tabs and detail screens
│   │   │   ├── (provider)/           Provider tabs and detail screens
│   │   │   └── _layout.js            Root layout with auth routing
│   │   └── auth/session.js           JWT persistence via Expo SecureStore
│   ├── .env.example                  Safe API URL template
│   └── package.json
├── docs/
│   └── API.md                        Route inventory and authorization reference
├── screenshots/                      Add UI screenshots here
├── PHASE10_E2E_REPORT.md
├── PHASE11_SECURITY_REPORT.md
├── PHASE12_WEB_FIX_REPORT.md
└── README.md
```

---

## Database design

Seven tables with UUID primary keys, foreign-key constraints, and `TIMESTAMPTZ` audit columns.

| Table | Purpose |
|---|---|
| `users` | Customer and provider accounts; role is `customer` or `provider` |
| `provider_profiles` | Business name, description, service areas (`TEXT[]`), indicative price, availability |
| `categories` | Eight shared service categories (seeded) |
| `provider_categories` | Many-to-many: providers ↔ categories |
| `service_requests` | Requests linking a customer, provider, and category; status workflow |
| `status_history` | Ordered log of every status transition with optional rejection reason |
| `reviews` | One review per completed request; 1–5 star rating and comment |

Full schema: [`backend/database/schema.sql`](backend/database/schema.sql)

Status workflow: `pending → accepted → in_progress → completed`
Cancellation: `pending → cancelled` (customer)
Rejection: `pending → rejected` (provider)

> An ER diagram is not currently included. The schema SQL is the authoritative reference.

---

## Installation and setup

### Prerequisites

- Node.js 18 or later
- A PostgreSQL database (Supabase free tier recommended)
- Expo CLI (`npm install -g expo-cli`) for mobile development

### Clone the repository

```bash
git clone https://github.com/marepallyvaishnavigoud/Local-Services-Marketplace.git
cd Local-Services-Marketplace
```

---

## Backend setup

```bash
cd backend
npm install
```

### Environment variables

Copy the template and fill in your values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port (default `5000`) |
| `DATABASE_URL` | Yes | PostgreSQL connection URI from Supabase |
| `NODE_ENV` | Yes | `development` or `production` |
| `CLIENT_ORIGIN` | Production | Comma-separated allowed browser origins |
| `JWT_SECRET` | Yes | Random secret, minimum 32 characters |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `1d`) |
| `DATABASE_SSL_CA_CERT_PATH` | No | Path to CA cert (default `certs/prod-ca-2021.crt`) |

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Database setup

Run once against your Supabase database using the SQL Editor or `psql`:

```sql
-- 1. Create all tables and indexes
\i backend/database/schema.sql

-- 2. Seed the eight service categories
\i backend/database/seed.sql
```

### Start the backend

```bash
npm run dev    # development with auto-reload
npm start      # production start
```

### Health checks

```
GET http://localhost:5000/api/health       → API status
GET http://localhost:5000/api/health/db    → PostgreSQL connectivity
```

---

## Mobile application setup

```bash
cd mobile
npm install
```

### Environment variables

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_API_URL` | Backend API base URL (e.g. `http://10.0.2.2:5000/api` for Android emulator) |

### Run the app

```bash
npm start          # Expo dev server
npm run android    # Android emulator
npm run ios        # iOS simulator (macOS only)
npm run web        # Web browser
```

The API base URL defaults to `http://10.0.2.2:5000/api` on Android and `http://localhost:5000/api` on other platforms when `EXPO_PUBLIC_API_URL` is not set. Set it to your deployed backend URL for production builds.

---

## API documentation

Full route reference: [`docs/API.md`](docs/API.md)

### Route summary

| Group | Endpoints |
|---|---|
| Health | `GET /api/health`, `GET /api/health/db` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Customer | `GET /api/customer/categories`, `GET /api/customer/providers`, `GET /api/customer/providers/:id` |
| Requests | `POST /api/requests`, `GET /api/requests/my-requests`, `GET /api/requests/:id`, `DELETE /api/requests/:id` |
| Provider profile | `POST/GET/PUT /api/provider/profile`, `GET/PUT /api/provider/categories`, `PUT /api/provider/availability`, `GET /api/provider/dashboard` |
| Provider requests | `GET /api/provider/requests`, `GET /api/provider/requests/:id`, `PATCH …/accept`, `PATCH …/reject`, `PATCH …/status` |
| Reviews | `POST /api/reviews`, `GET /api/reviews/provider/:id`, `GET /api/reviews/provider/:id/summary` |

All protected endpoints require `Authorization: Bearer <jwt>`. Customer endpoints return `403` for provider tokens and vice versa.

---

## Testing results

### Backend regression suites (live database)

Run from `backend/`:

```bash
npm run test:auth        # 13 checks
npm run test:provider    # 10 checks
npm run test:customer    # 20 checks
npm run test:tracking    # 16 checks
npm run test:reviews     # 18 checks
```

| Suite | Checks | Status |
|---|---|---|
| Authentication | 13 | ✅ Passed |
| Provider management | 10 | ✅ Passed |
| Customer and requests | 20 | ✅ Passed |
| Request tracking | 16 | ✅ Passed |
| Reviews and ratings | 18 | ✅ Passed |
| **Total** | **77** | **✅ All passed** |

### Mobile checks

Run from `mobile/`:

```bash
npm run lint                                              # Expo lint
npx expo export --platform android                       # Android bundle
npx expo export --platform web --no-minify               # Web bundle (SSR)
npx tsc --noEmit --allowJs --checkJs --skipLibCheck      # Explicit JS check
```

| Check | Status |
|---|---|
| Expo lint | ✅ Passed |
| Android bundle export | ✅ Passed |
| Web bundle export (SSR) | ✅ Passed |
| Explicit JS typecheck | ⚠️ 269 pre-existing diagnostics (see [PHASE12_WEB_FIX_REPORT.md](PHASE12_WEB_FIX_REPORT.md)) |
| Interactive mobile UI | ⚠️ Not yet verified manually |

---

## Security measures

- **Parameterized SQL** — all database queries use `pg` parameterized statements; no string interpolation.
- **Zod validation** — every request body is validated before reaching the database.
- **JWT authentication** — tokens are signed with a private secret; role and user ID come from the verified token, never from request body fields.
- **Role middleware** — customer and provider routes enforce the correct role; wrong-role requests return `403`.
- **Ownership checks** — customers can only access their own requests; providers can only access requests assigned to them.
- **bcrypt password hashing** — passwords are hashed with bcryptjs; hashes are never returned in API responses.
- **Verified TLS** — PostgreSQL connections use strict certificate and hostname verification against the public Supabase CA (`backend/certs/prod-ca-2021.crt`).
- **Helmet** — HTTP security headers applied to all responses.
- **CORS** — configurable allowed origins via `CLIENT_ORIGIN`; native requests without an `Origin` header are always accepted.
- **No secrets in Git** — `.env` files are gitignored; only `.env.example` templates with placeholders are committed.
- **Dependency audit** — backend production audit: zero vulnerabilities. Mobile: three moderate nodes in the Expo SDK 58 `minimatch` chain (no fix available without downgrading Expo). See [PHASE11_SECURITY_REPORT.md](PHASE11_SECURITY_REPORT.md).

---

## Screenshots

Screenshots have not been captured yet. The `screenshots/` directory is reserved for real UI captures.

**Screens to capture:**

| Screen | Role | Description |
|---|---|---|
| `screenshots/auth-register.png` | Both | Registration form |
| `screenshots/auth-login.png` | Both | Login form |
| `screenshots/customer-home.png` | Customer | Provider search and filter |
| `screenshots/customer-provider-profile.png` | Customer | Provider detail with categories and rating |
| `screenshots/customer-new-request.png` | Customer | New service request form |
| `screenshots/customer-requests.png` | Customer | Request list with statuses |
| `screenshots/customer-request-detail.png` | Customer | Request detail with status history |
| `screenshots/customer-review.png` | Customer | Review submission form |
| `screenshots/provider-dashboard.png` | Provider | Dashboard with request counts |
| `screenshots/provider-profile.png` | Provider | Profile edit screen |
| `screenshots/provider-requests.png` | Provider | Incoming request list |
| `screenshots/provider-request-detail.png` | Provider | Request detail with accept/reject actions |

**How to capture:** Run `npm start` in `mobile/`, open the app in an Android emulator or Expo Go, navigate to each screen, and use the emulator screenshot tool or `adb shell screencap`.

---

## Deployment information

The application has not been deployed yet. See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for the recommended deployment steps using Render (backend), Supabase (database), and Expo EAS (Android build).

---

## Documentation and reports

| Document | Description |
|---|---|
| [`docs/API.md`](docs/API.md) | Full route inventory and authorization reference |
| [`backend/database/schema.sql`](backend/database/schema.sql) | Database schema |
| [`PHASE10_E2E_REPORT.md`](PHASE10_E2E_REPORT.md) | End-to-end test report |
| [`PHASE11_SECURITY_REPORT.md`](PHASE11_SECURITY_REPORT.md) | Security audit and dependency review |
| [`PHASE12_WEB_FIX_REPORT.md`](PHASE12_WEB_FIX_REPORT.md) | Web export fix and final validation |
| [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md) | Deployment guide (Render, Supabase, Expo EAS) |

---

## Future enhancements

- Add an ER diagram and a generated OpenAPI specification or Postman collection.
- Resolve the 269 explicit JavaScript diagnostics with JSDoc types.
- Add interactive Android and web workflow tests and publish reviewed screenshots.
- Implement JWT token revocation (blocklist or short-lived refresh token pattern).
- Revisit the mobile `minimatch` advisories when Expo provides a compatible patched dependency chain.
- Add push notifications for request status changes.
- Add real-time provider availability updates.
