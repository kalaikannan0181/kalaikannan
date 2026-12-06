# Vercel deployment and private portfolio editing

## 1. Configure Supabase

Create a Supabase project and run `supabase/migrations/202612060001_portfolio_storage.sql` in the Supabase SQL Editor. The migration creates the portfolio content, editor-session, rate-limit, and revision tables, plus a public-read-only media bucket.

The browser only calls this portfolio's same-origin API. Do not put the Supabase service-role key in a `VITE_` variable or client-side code.

To copy the current `server/data/portfolio.json` and any referenced local `/uploads/` images into Supabase, set the two Supabase variables in a local, ignored `.env` file and run `npm run migrate:portfolio`.

## 2. Configure Vercel environment variables

In the Vercel project settings, add these values for each environment where editing should be enabled:

- `SUPABASE_URL`: the Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: the server-only service-role key
- `PORTFOLIO_EDIT_PASSWORD_HASH`: a salted hash generated in the next step

Generate a passphrase hash locally with `npm run hash:passphrase`. The passphrase must be at least 16 characters. Copy the printed hash into Vercel; do not commit it or put it in a `VITE_` variable. Redeploy after setting the variables.

The app also supports `PORTFOLIO_EDIT_SECRET` for local development only. Production requires `PORTFOLIO_EDIT_PASSWORD_HASH`.

## 3. Deploy

Vercel uses `pnpm-lock.yaml` for the frozen dependency install, builds the Vite site into `dist`, and serves the Express API through the function in `api/[...route].js`.

After deployment, check `/api/health`. A healthy production API returns HTTP 200. If required server variables are missing, it returns HTTP 503 without revealing their values.

## Local development

Copy `.env.example` to `.env`. For local edits, set a private `PORTFOLIO_EDIT_SECRET`; local data and uploads use `server/data` and `server/uploads`. Do not commit `.env` or local uploads.
