# Deployment Guide — Vercel + Supabase + GitHub

Follow these steps to deploy **Sri Vinayaka All Celebrations** using 100% free-tier infrastructure.

## Step 1: Prepare Supabase

1. Create a free project at [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** in your Supabase project.
3. Run the migration scripts from `supabase/migrations/` in numerical order:
   - `0001_extensions_and_enums.sql`
   - `0002_core_tables.sql`
   - `0003_booking_locking_and_rls.sql`
   - `0004_storage_buckets_and_policies.sql`
4. Optionally run `supabase/seed.sql` to populate generic demo categories, sample packages, and default settings.
5. Navigate to **Project Settings -> API** and copy:
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key -> `SUPABASE_SERVICE_ROLE_KEY`

## Step 2: Push Code to GitHub

1. Create a repository at [https://github.com/new](https://github.com/new).
2. From this project root, initialize and push:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Sri Vinayaka All Celebrations platform"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

## Step 3: Deploy to Vercel

1. Sign in at [https://vercel.com/signup](https://vercel.com/signup) with GitHub.
2. Click **Add New -> Project** and select your repository.
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_NAME` = `Sri Vinayaka All Celebrations`
   - `NEXT_PUBLIC_APP_URL` = `https://<your-vercel-project>.vercel.app` (update after first deploy if needed)
4. Click **Deploy**. Vercel detects `bun.lock`, installs with `bun install`, runs `bun run build`, and assigns a free `.vercel.app` domain.

## Step 4: Configure Supabase Auth Redirect URLs

1. In Supabase -> **Authentication -> URL Configuration**:
   - Set **Site URL** to your Vercel domain (e.g., `https://your-project.vercel.app`).
   - Add `https://your-project.vercel.app/**` and `http://localhost:3000/**` to **Redirect URLs**.
