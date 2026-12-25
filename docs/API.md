# API reference

Base URL for local development: `http://localhost:5000/api`. Customer and provider endpoints require a bearer JWT unless noted. The API uses Zod validation and returns JSON. IDs in path examples are UUIDs.

## Health

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/health` | Public API health |
| `GET` | `/health/db` | Public database connectivity status; never returns credentials |

## Authentication

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/auth/register` | Public; creates a `customer` or `provider` |
| `POST` | `/auth/login` | Public; returns JWT and safe user information |
| `GET` | `/auth/me` | Authenticated customer or provider |
| `POST` | `/auth/logout` | Authenticated customer or provider; client discards its stateless token |

Register example:

```json
{
  "name": "Asha Kumar",
  "email": "asha@example.com",
  "password": "replace-with-a-private-password",
  "role": "customer"
}
```

## Customer discovery and requests

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/customer/categories` | Customer |
| `GET` | `/customer/providers` | Customer; supports search/filter query parameters documented in the root README |
| `GET` | `/customer/providers/:providerId` | Customer |
| `POST` | `/requests` | Customer; creates a request |
| `GET` | `/requests/my-requests` | Customer; own requests only |
| `GET` | `/requests/:requestId` | Customer; own request only |
| `DELETE` | `/requests/:requestId` | Customer; cancels an eligible own request |

## Provider management and request tracking

All `/provider` routes require an authenticated provider. Provider identity and ownership come from the JWT.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/provider/profile` | Create/complete own business profile |
| `GET` | `/provider/profile` | Read own profile |
| `PUT` | `/provider/profile` | Update own profile |
| `GET` | `/provider/categories` | List available categories |
| `PUT` | `/provider/categories` | Replace selected categories |
| `PUT` | `/provider/availability` | Set availability |
| `GET` | `/provider/dashboard` | Profile, category, availability, and request summary |
| `GET` | `/provider/requests` | List own incoming requests |
| `GET` | `/provider/requests/:requestId` | Read an assigned request |
| `PATCH` | `/provider/requests/:requestId/accept` | Accept a pending request |
| `PATCH` | `/provider/requests/:requestId/reject` | Reject a pending request |
| `PATCH` | `/provider/requests/:requestId/status` | Advance a request through valid statuses |

## Reviews and ratings

All review routes require a valid JWT. Only customers can submit; review submission requires the customer's own completed request. A unique database constraint enforces one review per request.

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/reviews` | Customer; body includes `requestId`, integer `rating` from 1 to 5, and optional `comment` |
| `GET` | `/reviews/provider/:providerId` | Authenticated customer or provider; providers may access only their own reviews; results are paginated |
| `GET` | `/reviews/provider/:providerId/summary` | Authenticated customer or provider; providers may access only their own summary |

Review example:

```json
{
  "requestId": "COMPLETED_REQUEST_UUID",
  "rating": 5,
  "comment": "Excellent service."
}
```

## Error and authentication behavior

Send protected calls with `Authorization: Bearer <jwt>`. Missing, invalid, or expired tokens return `401`; a valid token with the wrong role returns `403`. Invalid request bodies return `400`. The API does not return password hashes or database credentials. Logout is client-side token discard because JWTs are stateless; tokens remain valid until expiration.

The source of truth for route wiring is `backend/src/routes/`; validation and request examples are also described in the corresponding sections of the root README. No generated OpenAPI file or Postman collection is included.
