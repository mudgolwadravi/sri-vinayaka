# Admin Setup & Operations Guide

## 1. Creating the First Admin Account

1. Register a normal user account through `/register` (or create a user in Supabase -> **Authentication -> Users**).
2. In Supabase **SQL Editor**, promote that user to `super_admin` by running:
   ```sql
   UPDATE public.users
   SET role = 'super_admin'
   WHERE email = 'your-owner-email@example.com';

   INSERT INTO public.admin_profiles (user_id, display_name, title)
   SELECT id, full_name, 'Owner'
   FROM public.users
   WHERE email = 'your-owner-email@example.com'
   ON CONFLICT (user_id) DO NOTHING;
   ```
3. Sign out and sign back in at `/login`, then visit `/admin`.

## 2. Initial Business Configuration

Inside `/admin/settings`, configure your live business details (none are hardcoded):

- **General**: Business name, address, phone, WhatsApp number, email, Instagram URL, Google Maps link.
- **Booking Rules**: Operating hours, open days, minimum/maximum booking durations, buffer period between events, guest booking toggle.
- **Pricing & Payments**: Hourly rate, weekend rate adjustments, advance payment percentage, UPI ID, and cancellation policy text.
- **Content & Media**: Upload venue photos, manage gallery items, customize celebration categories, packages, and testimonials.

## 3. Verifying Manual UPI Payments

1. When a customer selects **UPI Payment**, they see your configured UPI ID and submit a transaction reference (UTR).
2. The booking/payment stays in `pending_verification` status.
3. Confirm receipt in your bank/UPI app, then click **Verify Payment** in `/admin/bookings`.
