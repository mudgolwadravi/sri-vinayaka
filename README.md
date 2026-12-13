# Sri Vinayaka All Celebrations — Online Booking & Venue Platform

Official web platform and hourly venue booking engine for **Sri Vinayaka All Celebrations**.

- **Instagram**: [https://www.instagram.com/sri_vinayaka_all_celebrations_/](https://www.instagram.com/sri_vinayaka_all_celebrations_/)

## Tech Stack

- **Framework**: Next.js (App Router, TypeScript)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui primitives, Lucide React
- **Database, Auth & Storage**: Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **Hosting**: Vercel (Free Tier compatible)
- **Testing**: Vitest (unit/API) & Playwright (end-to-end)

## Key Capabilities

- **Customer Website**: Homepage, About Us, Gallery, Celebration Categories, Packages, Availability Calendar, Book Now flow, Customer Auth, My Bookings, Contact, FAQs, and Policy pages.
- **Double-Booking Prevention**: PostgreSQL `btree_gist` exclusion constraints over `tstzrange` + transactional RPC locking + 10-minute temporary slot holds + idempotency keys.
- **Payment Options (No Gateway Required)**: Pay at Venue, Manual UPI verification workflow, and Admin-recorded Advance/Full payments (extensible to Razorpay later).
- **Admin Dashboard**: Bookings overview, manual bookings, availability/blocked slots, hourly/weekend/coupon pricing, gallery & CMS management, customer directory, and CSV revenue reports.

## Local Development

1. Copy `.env.example` to `.env.local` and fill in your Supabase credentials (see `SERVICE_SETUP.md`):
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Documentation

- [`SERVICE_SETUP.md`](./SERVICE_SETUP.md) — Free-tier external service setup checklist
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — Step-by-step GitHub, Supabase, and Vercel deployment guide
- [`ADMIN_GUIDE.md`](./ADMIN_GUIDE.md) — Owner guide for first-time admin setup and configuration
