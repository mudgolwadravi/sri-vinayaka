-- ============================================================================
-- Migration 0002: All 18 Core Tables, Keys, Indexes & Constraints
-- Sri Vinayaka All Celebrations
-- ============================================================================

-- 1. users (mirrors auth.users + stores RBAC role)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  role public.user_role NOT NULL DEFAULT 'customer',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. customer_profiles
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  preferred_contact TEXT NOT NULL DEFAULT 'whatsapp' CHECK (preferred_contact IN ('whatsapp', 'phone', 'email')),
  city TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  marketing_opt_in BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. admin_profiles
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Administrator',
  permissions JSONB NOT NULL DEFAULT '{"manage_bookings": true, "manage_pricing": true, "manage_settings": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. venues
CREATE TABLE IF NOT EXISTS public.venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  capacity INTEGER NOT NULL DEFAULT 60 CHECK (capacity > 0),
  area_sqft INTEGER NOT NULL DEFAULT 1500 CHECK (area_sqft > 0),
  base_hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (base_hourly_rate >= 0),
  weekend_hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (weekend_hourly_rate >= 0),
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  address TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. venue_images
CREATE TABLE IF NOT EXISTS public.venue_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'venue',
  image_url TEXT NOT NULL,
  storage_path TEXT DEFAULT '',
  alt_text TEXT NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. operating_hours
CREATE TABLE IF NOT EXISTS public.operating_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  is_open BOOLEAN NOT NULL DEFAULT true,
  open_time TIME NOT NULL DEFAULT '09:00:00',
  close_time TIME NOT NULL DEFAULT '22:00:00',
  special_hourly_rate NUMERIC(10, 2) CHECK (special_hourly_rate IS NULL OR special_hourly_rate >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_venue_day UNIQUE (venue_id, day_of_week),
  CONSTRAINT chk_open_before_close CHECK (NOT is_open OR close_time > open_time)
);

-- 7. blocked_slots
CREATE TABLE IF NOT EXISTS public.blocked_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  block_type public.block_type NOT NULL DEFAULT 'time_interval',
  block_date DATE NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  time_range TSTZRANGE GENERATED ALWAYS AS (tstzrange(start_at, end_at, '[)')) STORED,
  reason TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_blocked_range CHECK (end_at > start_at)
);

-- 8. celebration_categories
CREATE TABLE IF NOT EXISTS public.celebration_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  ideal_guest_count TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. packages
CREATE TABLE IF NOT EXISTS public.packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.celebration_categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  base_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (base_price >= 0),
  duration_hours INTEGER NOT NULL DEFAULT 2 CHECK (duration_hours >= 1 AND duration_hours <= 24),
  max_guests INTEGER NOT NULL DEFAULT 30 CHECK (max_guests > 0),
  cover_image_url TEXT NOT NULL DEFAULT '',
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. package_services (add-ons & optional services)
CREATE TABLE IF NOT EXISTS public.package_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID REFERENCES public.packages(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  pricing_type TEXT NOT NULL DEFAULT 'flat' CHECK (pricing_type IN ('flat', 'per_hour', 'per_guest')),
  is_optional BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. coupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  discount_type public.discount_type NOT NULL DEFAULT 'percentage',
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_booking_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_booking_amount >= 0),
  max_discount_amount NUMERIC(10, 2) CHECK (max_discount_amount IS NULL OR max_discount_amount >= 0),
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. bookings (with effective_range including buffer_minutes for concurrency locking)
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE RESTRICT,
  customer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.celebration_categories(id) ON DELETE SET NULL,
  package_id UUID REFERENCES public.packages(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  guest_count INTEGER NOT NULL CHECK (guest_count > 0),
  booking_date DATE NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  duration_hours NUMERIC(4, 2) NOT NULL CHECK (duration_hours > 0),
  buffer_minutes INTEGER NOT NULL DEFAULT 30 CHECK (buffer_minutes >= 0 AND buffer_minutes <= 240),
  effective_range TSTZRANGE GENERATED ALWAYS AS (
    tstzrange(start_at, end_at + make_interval(mins => buffer_minutes), '[)')
  ) STORED,
  selected_addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  coupon_code TEXT,
  base_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (base_amount >= 0),
  addons_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (addons_amount >= 0),
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  advance_required NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (advance_required >= 0),
  paid_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  status public.booking_status NOT NULL DEFAULT 'pending',
  payment_method public.payment_method NOT NULL DEFAULT 'pay_at_venue',
  payment_status public.payment_status NOT NULL DEFAULT 'unpaid',
  source public.booking_source NOT NULL DEFAULT 'online',
  notes TEXT NOT NULL DEFAULT '',
  idempotency_key TEXT UNIQUE,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT DEFAULT '',
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_booking_end_after_start CHECK (end_at > start_at)
);

-- 13. temporary_reservations (10-minute slot holds)
CREATE TABLE IF NOT EXISTS public.temporary_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  session_token TEXT NOT NULL,
  customer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  buffer_minutes INTEGER NOT NULL DEFAULT 30 CHECK (buffer_minutes >= 0 AND buffer_minutes <= 240),
  effective_range TSTZRANGE GENERATED ALWAYS AS (
    tstzrange(start_at, end_at + make_interval(mins => buffer_minutes), '[)')
  ) STORED,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '10 minutes'),
  status public.reservation_status NOT NULL DEFAULT 'active',
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_temp_end_after_start CHECK (end_at > start_at)
);

-- 14. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  provider public.payment_method NOT NULL,
  payment_type TEXT NOT NULL DEFAULT 'advance' CHECK (payment_type IN ('advance', 'full', 'balance')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status public.payment_record_status NOT NULL DEFAULT 'pending',
  upi_id_used TEXT DEFAULT '',
  payment_reference TEXT NOT NULL DEFAULT '',
  transaction_id TEXT DEFAULT '',
  proof_image_url TEXT DEFAULT '',
  verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  notes TEXT DEFAULT '',
  gateway_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  occasion TEXT NOT NULL DEFAULT '',
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 16. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'booking_update',
  channel TEXT NOT NULL DEFAULT 'in_app',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 17. business_settings (single-row configuration store)
CREATE TABLE IF NOT EXISTS public.business_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'Sri Vinayaka All Celebrations',
  logo_url TEXT DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  instagram_url TEXT NOT NULL DEFAULT 'https://www.instagram.com/sri_vinayaka_all_celebrations_/',
  google_maps_url TEXT DEFAULT '',
  default_hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (default_hourly_rate >= 0),
  weekend_hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (weekend_hourly_rate >= 0),
  min_duration_hours INTEGER NOT NULL DEFAULT 1 CHECK (min_duration_hours >= 1),
  max_duration_hours INTEGER NOT NULL DEFAULT 12 CHECK (max_duration_hours >= min_duration_hours),
  slot_step_minutes INTEGER NOT NULL DEFAULT 60 CHECK (slot_step_minutes IN (30, 60)),
  buffer_minutes INTEGER NOT NULL DEFAULT 30 CHECK (buffer_minutes >= 0 AND buffer_minutes <= 240),
  advance_payment_percentage NUMERIC(5, 2) NOT NULL DEFAULT 30 CHECK (advance_payment_percentage >= 0 AND advance_payment_percentage <= 100),
  upi_id TEXT NOT NULL DEFAULT '',
  upi_payee_name TEXT NOT NULL DEFAULT 'Sri Vinayaka All Celebrations',
  allow_guest_booking BOOLEAN NOT NULL DEFAULT true,
  cancellation_policy TEXT NOT NULL DEFAULT '',
  privacy_policy TEXT NOT NULL DEFAULT '',
  terms_and_conditions TEXT NOT NULL DEFAULT '',
  homepage_hero_title TEXT NOT NULL DEFAULT 'Private Celebrations, Crafted by the Hour',
  homepage_hero_subtitle TEXT NOT NULL DEFAULT '',
  homepage_about_excerpt TEXT NOT NULL DEFAULT '',
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 18. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bookings_venue_date ON public.bookings(venue_id, booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON public.bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_effective_range ON public.bookings USING GIST (effective_range);
CREATE INDEX IF NOT EXISTS idx_temp_res_expires ON public.temporary_reservations(expires_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_temp_res_effective_range ON public.temporary_reservations USING GIST (effective_range);
CREATE INDEX IF NOT EXISTS idx_blocked_slots_range ON public.blocked_slots USING GIST (time_range);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON public.payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, created_at DESC);

-- Updated-at triggers
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users', 'customer_profiles', 'admin_profiles', 'venues', 'venue_images',
    'operating_hours', 'blocked_slots', 'celebration_categories', 'packages',
    'package_services', 'coupons', 'bookings', 'temporary_reservations',
    'payments', 'reviews', 'notifications', 'business_settings'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END
$$;
