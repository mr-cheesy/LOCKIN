# LOCKIN — Render Deployment & Setup Guide

LOCKIN runs as a **self-contained full-stack application on Render**:
- **Web Service (`Node`)**: Serves both the Express REST API (`/api/*`) and the built React frontend (`dist/`).
- **Render PostgreSQL (`lockin-db`)**: Stores users, tasks, focus sessions, settings, notifications, global daily rankings, friend groups, overtake/leader events, and contact submissions.
- **Automatic Migrations**: On startup, `server/db.ts` automatically runs `server/schema.sql` (`CREATE TABLE IF NOT EXISTS ...`), so every table and index is created automatically on first deploy.

---

## Option A: One-Click Blueprint Setup (Recommended)

[`render.yaml`](render.yaml) is already included in this repository.

1. Push this project to GitHub, GitLab, or Bitbucket:
   ```bash
   git init
   git add .
   git commit -m "Initial LOCKIN Render full-stack app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. Sign in to [dashboard.render.com](https://dashboard.render.com).
3. Click **New + → Blueprint**.
4. Connect your repository. Render reads [`render.yaml`](render.yaml) and automatically shows:
   - PostgreSQL database: **`lockin-db`**
   - Web Service: **`lockin`** (with `DATABASE_URL` linked and `JWT_SECRET` auto-generated)
5. Click **Apply**.
6. Wait ~2–3 minutes for the initial build. When live, open `https://<your-service>.onrender.com` — Sign Up, Tasks, Focus Timer, Progress, Global Daily Rankings, and Friend Groups will all persist directly to your Render PostgreSQL database!

---

## Option B: Manual Setup on Render

If you prefer creating services manually in Render Dashboard:

1. **Create PostgreSQL**:
   - Click **New + → PostgreSQL**, name it `lockin-db`, choose Free (or Starter), and click **Create Database**.
   - Copy the **Internal Database URL**.
2. **Create Web Service**:
   - Click **New + → Web Service** and connect your repository.
   - **Runtime**: `Node`
   - **Build Command**: `npm install --include=dev && npm run build:all`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. **Environment Variables** (under **Environment** tab):
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(paste the Internal Database URL from step 1)*
   - `JWT_SECRET` = *(generate a random 32+ character secret string)*
   - `VITE_CONTACT_EMAIL` = *(optional support email displayed on `/contact`)*
4. Click **Create Web Service**.

---

## Running Locally

### Frontend + Backend with Local or Render PostgreSQL

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `DATABASE_URL` (either a local Postgres URL or your Render PostgreSQL **External Database URL**) and `JWT_SECRET` in `.env`.
3. Run the API server and Vite frontend in two terminals:
   ```bash
   # Terminal 1 — Express API (port 4000)
   npm run dev:server

   # Terminal 2 — Vite Frontend (port 5173, proxies /api -> localhost:4000)
   npm run dev
   ```

> **Demo Mode Fallback:** If `DATABASE_URL` is not configured or the API server isn't running, LOCKIN clearly notifies you on `/login` and lets you explore the entire workspace locally in **Demo Mode**.

---

## Notes on Render Free Tier

- Free Web Services spin down after 15 minutes of inactivity and take ~30–50 seconds to wake on the next request.
- Free Render PostgreSQL databases expire after 30 days unless upgraded to a paid plan (see Render's current PostgreSQL pricing).
- Avatars are stored directly as validated Base64 data URLs in PostgreSQL (`users.avatar_url`, max 2 MB) so profile photos persist cleanly across Render deploys without needing ephemeral disk storage.
