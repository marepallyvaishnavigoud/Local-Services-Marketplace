# Deployment Guide

This guide covers deploying the Local Services Marketplace backend to **Render**, using **Supabase** for PostgreSQL, and building the Android app with **Expo EAS**.

> **Status:** The application has not been deployed yet. Complete the steps below after reviewing the readiness report.

---

## Platform overview

| Service | Purpose | Free tier |
|---|---|---|
| [Supabase](https://supabase.com) | PostgreSQL database | Free: 500 MB storage, 2 projects, pauses after 1 week of inactivity |
| [Render](https://render.com) | Backend Node.js hosting | Free: web service spins down after 15 min of inactivity; 750 hrs/month |
| [Expo EAS](https://expo.dev/eas) | Android/iOS builds | Free: limited build minutes per month |
| Vercel | Not applicable | The mobile app is React Native, not a Next.js/React web app |

**Pricing risks:**
- Render free tier services spin down when idle; the first request after inactivity takes ~30 seconds to respond. Upgrade to a paid instance ($7/month) for always-on production use.
- Supabase free projects pause after 1 week of inactivity. Restore them from the Supabase dashboard. Upgrade to Pro ($25/month) for production.
- Expo EAS free tier has a limited number of build minutes per month. Check current limits at [expo.dev/pricing](https://expo.dev/pricing).

---

## Step 1 — Database (Supabase)

Your database is already configured on Supabase. For a new deployment:

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **Project Settings → Database → Connection string → URI** and copy the connection string.
3. URL-encode any special characters in the password.
4. Open the **SQL Editor** and run:
   ```sql
   -- Run schema first
   -- Paste the contents of backend/database/schema.sql

   -- Then seed categories
   -- Paste the contents of backend/database/seed.sql
   ```
5. The `backend/certs/prod-ca-2021.crt` file in the repository is the public Supabase root CA. It is already committed and will be used automatically by the backend for verified TLS.

---

## Step 2 — Backend (Render)

### Create the web service

1. Go to [render.com](https://render.com) and sign in.
2. Click **New → Web Service**.
3. Connect your GitHub repository: `marepallyvaishnavigoud/Local-Services-Marketplace`.
4. Configure the service:

| Setting | Value |
|---|---|
| **Name** | `local-services-api` (or your choice) |
| **Root directory** | `backend` |
| **Runtime** | `Node` |
| **Build command** | `npm install` |
| **Start command** | `npm start` |
| **Instance type** | Free (or Starter for always-on) |

### Set environment variables on Render

In the Render dashboard under **Environment**, add:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `10000` (Render assigns this automatically via `PORT`) |
| `DATABASE_URL` | Your Supabase PostgreSQL connection URI |
| `JWT_SECRET` | A random secret of at least 32 characters |
| `JWT_EXPIRES_IN` | `1d` |
| `CLIENT_ORIGIN` | Your deployed frontend origin(s), comma-separated |
| `DATABASE_SSL_CA_CERT_PATH` | `certs/prod-ca-2021.crt` |

> Do not set `PORT` manually on Render — it injects it automatically. The backend reads `process.env.PORT`.

### Generate a JWT secret

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Verify the deployment

After Render finishes deploying:

```
GET https://<your-render-app>.onrender.com/api/health
GET https://<your-render-app>.onrender.com/api/health/db
```

Both should return `200`. The `/api/health/db` endpoint confirms PostgreSQL connectivity.

---

## Step 3 — Mobile app production configuration

### Update the API base URL

Before building for production, set `EXPO_PUBLIC_API_URL` to your deployed Render backend URL.

In `mobile/.env` (create from `.env.example`):

```
EXPO_PUBLIC_API_URL=https://<your-render-app>.onrender.com/api
```

For EAS builds, set this as an EAS secret or in `eas.json` under the production profile.

### Update app.json

Before submitting to app stores, update `mobile/app.json`:

```json
{
  "expo": {
    "name": "Local Services Marketplace",
    "slug": "local-services-marketplace",
    "version": "1.0.0",
    "android": {
      "package": "com.yourname.localservices"
    },
    "ios": {
      "bundleIdentifier": "com.yourname.localservices"
    }
  }
}
```

---

## Step 4 — Android build with Expo EAS

### Install EAS CLI

```bash
npm install -g eas-cli
eas login
```

### Initialize EAS in the mobile directory

```bash
cd mobile
eas build:configure
```

This creates `eas.json`. A minimal production profile:

```json
{
  "build": {
    "production": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

### Set the API URL as an EAS secret

```bash
eas secret:create --scope project --name EXPO_PUBLIC_API_URL --value "https://<your-render-app>.onrender.com/api"
```

### Build the Android APK

```bash
eas build --platform android --profile production
```

EAS will queue the build and provide a download link when complete. The free tier has limited monthly build minutes.

### Local export (no EAS account required)

For a local bundle export only (not a distributable APK):

```bash
cd mobile
npx expo export --platform android
```

Output is written to `mobile/dist/`.

---

## Step 5 — CORS configuration for production

Set `CLIENT_ORIGIN` on Render to the origins that need browser access. For a web deployment:

```
CLIENT_ORIGIN=https://your-web-app.example.com
```

Native mobile requests do not send an `Origin` header and are always accepted regardless of `CLIENT_ORIGIN`.

---

## Deployment verification checklist

- [ ] `GET /api/health` returns `200` with `{ "status": "ok" }`
- [ ] `GET /api/health/db` returns `200` with `{ "status": "ok" }`
- [ ] `POST /api/auth/register` creates a new account
- [ ] `POST /api/auth/login` returns a JWT
- [ ] `GET /api/auth/me` with the JWT returns the user object
- [ ] `GET /api/customer/providers` returns provider results
- [ ] Mobile app connects to the deployed API URL
- [ ] JWT tokens are stored and retrieved correctly on device

---

## Common deployment errors

| Error | Cause | Fix |
|---|---|---|
| `ECONNREFUSED` on `/api/health/db` | `DATABASE_URL` not set or wrong | Check Render environment variables |
| `certificate verify failed` | Wrong CA path | Ensure `DATABASE_SSL_CA_CERT_PATH=certs/prod-ca-2021.crt` and the file is committed |
| `JWT_SECRET is not set` | Missing env var | Add `JWT_SECRET` to Render environment |
| 503 on first request | Render free tier spin-down | Wait ~30 seconds or upgrade to a paid instance |
| CORS error in browser | `CLIENT_ORIGIN` not set | Add the browser origin to `CLIENT_ORIGIN` on Render |
| `Cannot find module` | `npm install` not run | Ensure build command is `npm install` in Render settings |
| Supabase connection timeout | Project paused | Restore the project from the Supabase dashboard |
