# Service Setup Checklist — Sri Vinayaka All Celebrations

This checklist tracks all external free-tier services used by the platform. No paid subscriptions are required to launch.

## Service Status Summary

| Service | Purpose | Free option | Setup status |
| --- | --- | --- | --- |
| Vercel | Website hosting | Free tier | Pending |
| Supabase | Database and authentication | Free tier | Pending |
| Supabase Storage | Images | Free tier limits | Pending |
| GitHub | Source code management | Free | Pending |

---

## 1. GitHub (Source Code Management)

- **Why it is needed**: Stores your application source code and enables one-click automatic deployments to Vercel whenever changes are pushed.
- **Free tier**: Yes — unlimited public and private repositories.
- **Paid plan mandatory?**: No.
- **How to create an account**: Register at [https://github.com/signup](https://github.com/signup).
- **How to connect**:
  1. Create a new private or public repository (e.g., `sri-vinayaka-all-celebrations`).
  2. Push this project directory to the repository (`git remote add origin <your-repo-url> && git push -u origin main`).
- **Environment variables**: None required.

---

## 2. Supabase (PostgreSQL Database, Auth & Storage)

- **Why it is needed**: Powers the PostgreSQL database (with transaction locking and exclusion constraints to prevent double-bookings), customer/admin authentication, and image storage buckets.
- **Free tier**: Yes — includes 2 free active projects, 500 MB PostgreSQL database, 50,000 monthly active auth users, and 1 GB file storage.
- **Paid plan mandatory?**: No.
- **How to create an account**:
  1. Sign up at [https://supabase.com/dashboard](https://supabase.com/dashboard) (you can sign in using your GitHub account).
  2. Click **New Project**, choose an organization, set a strong database password, select the nearest region (e.g., **Mumbai `ap-south-1`** for India), and click **Create new project**.
- **How to connect**:
  1. In your Supabase project, go to **Project Settings -> API** (or **Connect -> App Frameworks**).
  2. Copy the **Project URL**, **anon public key**, and **service_role secret key** (keep `service_role` strictly server-side).
  3. Apply the SQL migrations in `supabase/migrations/` in order via the Supabase **SQL Editor** (or Supabase CLI).
- **Environment variables**:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `DATABASE_URL` *(optional, only needed for running local PostgreSQL integration tests)*

---

## 3. Supabase Storage (Venue, Gallery & Receipt Images)

- **Why it is needed**: Stores venue photos, celebration gallery images, package covers, and optional customer UPI payment reference screenshots.
- **Free tier**: Included in Supabase Free Tier (1 GB storage, 2 GB bandwidth).
- **Paid plan mandatory?**: No.
- **How to connect**: Automatically enabled with your Supabase project. Run `supabase/migrations/0004_storage_buckets_and_policies.sql` to create buckets and access policies.

---

## 4. Vercel (Website & API Hosting)

- **Why it is needed**: Hosts the Next.js frontend and secure server-side API routes with automatic HTTPS, global CDN, and image optimization.
- **Free tier**: Yes — Vercel Hobby plan (free for personal/non-commercial evaluation and starter deployments, includes automatic `.vercel.app` domain; custom domains are optional).
- **Paid plan mandatory?**: No.
- **How to create an account**: Sign up at [https://vercel.com/signup](https://vercel.com/signup) using your GitHub account.
- **How to connect**:
  1. Click **Add New -> Project** in the Vercel dashboard.
  2. Import your GitHub repository.
  3. Add all environment variables from `.env.example` under **Project Settings -> Environment Variables**.
  4. Click **Deploy**.
- **Environment variables**:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `NEXT_PUBLIC_APP_URL` (your assigned `https://<project>.vercel.app` URL)
  - `NEXT_PUBLIC_SITE_NAME` (`Sri Vinayaka All Celebrations`)
