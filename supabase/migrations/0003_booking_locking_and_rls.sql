-- ============================================================================
-- Migration 0003: Double-Booking Exclusion Constraints, Atomic RPCs, Auth Sync & RLS
-- Sri Vinayaka All Celebrations
-- ============================================================================

-- 1. Database-level Exclusion Constraints (Concurrency Protection)
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS excl_bookings_no_overlap;
ALTER TABLE public.bookings
  ADD CONSTRAINT excl_bookings_no_overlap
  EXCLUDE USING gist (
    venue_id WITH =,
    effective_range WITH &&
  )
  WHERE (status IN ('pending', 'confirmed'));

ALTER TABLE public.temporary_reservations DROP CONSTRAINT IF EXISTS excl_temp_res_no_overlap;
ALTER TABLE public.temporary_reservations
  ADD CONSTRAINT excl_temp_res_no_overlap
  EXCLUDE USING gist (
    venue_id WITH =,
    effective_range WITH &&
  )
  WHERE (status = 'active');

-- 2. Auth -> public.users sync trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.users.full_name),
        phone = COALESCE(NULLIF(EXCLUDED.phone, ''), public.users.phone);

  INSERT INTO public.customer_profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper: Check if current authenticated user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
      AND is_active = true
  );
$$;

-- 3. Automatic Expired Reservation Cleanup
CREATE OR REPLACE FUNCTION public.cleanup_expired_reservations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE public.temporary_reservations
  SET status = 'expired',
      updated_at = now()
  WHERE status = 'active'
    AND expires_at <= now();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- 4. Atomic Temporary Reservation RPC (10-minute hold + row lock)
CREATE OR REPLACE FUNCTION public.create_temporary_reservation(
  p_venue_id UUID,
  p_session_token TEXT,
  p_customer_id UUID,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_buffer_minutes INTEGER DEFAULT 30,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS public.temporary_reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.temporary_reservations;
  v_created public.temporary_reservations;
  v_range TSTZRANGE;
BEGIN
  IF p_end_at <= p_start_at THEN
    RAISE EXCEPTION 'End time must be after start time';
  END IF;

  -- Idempotency return
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.temporary_reservations
    WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN v_existing;
    END IF;
  END IF;

  -- Lock venue row to serialize concurrent holds/bookings on the same venue
  PERFORM 1 FROM public.venues WHERE id = p_venue_id AND is_active = true FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venue not found or inactive';
  END IF;

  -- Clean up expired holds first
  PERFORM public.cleanup_expired_reservations();

  v_range := tstzrange(p_start_at, p_end_at + make_interval(mins => p_buffer_minutes), '[)');

  -- Reject if blocked
  IF EXISTS (
    SELECT 1 FROM public.blocked_slots
    WHERE venue_id = p_venue_id
      AND time_range && v_range
  ) THEN
    RAISE EXCEPTION 'SLOT_BLOCKED: Selected time overlaps a blocked period';
  END IF;

  -- Reject if overlapping confirmed/pending booking
  IF EXISTS (
    SELECT 1 FROM public.bookings
    WHERE venue_id = p_venue_id
      AND status IN ('pending', 'confirmed')
      AND effective_range && v_range
  ) THEN
    RAISE EXCEPTION 'SLOT_CONFLICT: Selected time overlaps an existing booking';
  END IF;

  -- Release prior active holds belonging to this same session
  UPDATE public.temporary_reservations
  SET status = 'released'
  WHERE venue_id = p_venue_id
    AND session_token = p_session_token
    AND status = 'active';

  -- Insert new 10-minute hold (exclusion constraint prevents race conditions)
  INSERT INTO public.temporary_reservations (
    venue_id,
    session_token,
    customer_id,
    start_at,
    end_at,
    buffer_minutes,
    expires_at,
    status,
    idempotency_key
  )
  VALUES (
    p_venue_id,
    p_session_token,
    p_customer_id,
    p_start_at,
    p_end_at,
    p_buffer_minutes,
    now() + interval '10 minutes',
    'active',
    p_idempotency_key
  )
  RETURNING * INTO v_created;

  RETURN v_created;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'SLOT_CONFLICT: This slot was just reserved by another guest';
END;
$$;

-- 5. Atomic Booking Creation RPC (supports online + admin manual + idempotency)
CREATE OR REPLACE FUNCTION public.create_booking_atomic(
  p_venue_id UUID,
  p_customer_id UUID,
  p_category_id UUID,
  p_package_id UUID,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_guest_count INTEGER,
  p_booking_date DATE,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_duration_hours NUMERIC,
  p_buffer_minutes INTEGER,
  p_selected_addons JSONB,
  p_coupon_code TEXT,
  p_base_amount NUMERIC,
  p_addons_amount NUMERIC,
  p_discount_amount NUMERIC,
  p_total_amount NUMERIC,
  p_advance_required NUMERIC,
  p_payment_method public.payment_method,
  p_source public.booking_source,
  p_notes TEXT,
  p_session_token TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_transaction_id TEXT DEFAULT NULL,
  p_created_by UUID DEFAULT NULL
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.bookings;
  v_booking public.bookings;
  v_range TSTZRANGE;
  v_code TEXT;
  v_initial_status public.booking_status;
  v_initial_payment_status public.payment_status;
  v_payment_record_status public.payment_record_status;
BEGIN
  IF p_end_at <= p_start_at THEN
    RAISE EXCEPTION 'End time must be after start time';
  END IF;

  -- Idempotency check
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.bookings
    WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN v_existing;
    END IF;
  END IF;

  -- Lock venue row
  PERFORM 1 FROM public.venues WHERE id = p_venue_id AND is_active = true FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venue not found or inactive';
  END IF;

  -- Expire stale temporary holds
  PERFORM public.cleanup_expired_reservations();

  v_range := tstzrange(p_start_at, p_end_at + make_interval(mins => p_buffer_minutes), '[)');

  -- Check blocked slots
  IF EXISTS (
    SELECT 1 FROM public.blocked_slots
    WHERE venue_id = p_venue_id
      AND time_range && v_range
  ) THEN
    RAISE EXCEPTION 'SLOT_BLOCKED: Selected time overlaps a blocked period';
  END IF;

  -- Check bookings overlap
  IF EXISTS (
    SELECT 1 FROM public.bookings
    WHERE venue_id = p_venue_id
      AND status IN ('pending', 'confirmed')
      AND effective_range && v_range
  ) THEN
    RAISE EXCEPTION 'SLOT_CONFLICT: Selected time overlaps an existing booking';
  END IF;

  -- Check active holds from OTHER sessions
  IF EXISTS (
    SELECT 1 FROM public.temporary_reservations
    WHERE venue_id = p_venue_id
      AND status = 'active'
      AND expires_at > now()
      AND effective_range && v_range
      AND (p_session_token IS NULL OR session_token <> p_session_token)
  ) THEN
    RAISE EXCEPTION 'SLOT_HELD: Selected time is temporarily held by another guest';
  END IF;

  -- Convert matching session hold if any
  IF p_session_token IS NOT NULL THEN
    UPDATE public.temporary_reservations
    SET status = 'converted'
    WHERE venue_id = p_venue_id
      AND session_token = p_session_token
      AND status = 'active';
  END IF;

  v_code := 'SVAC-' || to_char(p_booking_date, 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  IF p_source = 'admin_manual' THEN
    v_initial_status := 'confirmed';
    v_initial_payment_status := 'unpaid';
  ELSIF p_payment_method = 'upi_manual' THEN
    v_initial_status := 'pending';
    v_initial_payment_status := 'pending_verification';
  ELSE
    v_initial_status := 'pending';
    v_initial_payment_status := 'unpaid';
  END IF;

  INSERT INTO public.bookings (
    booking_code,
    venue_id,
    customer_id,
    category_id,
    package_id,
    customer_name,
    customer_email,
    customer_phone,
    guest_count,
    booking_date,
    start_at,
    end_at,
    duration_hours,
    buffer_minutes,
    selected_addons,
    coupon_code,
    base_amount,
    addons_amount,
    discount_amount,
    total_amount,
    advance_required,
    paid_amount,
    status,
    payment_method,
    payment_status,
    source,
    notes,
    idempotency_key,
    created_by
  )
  VALUES (
    v_code,
    p_venue_id,
    p_customer_id,
    p_category_id,
    p_package_id,
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    p_guest_count,
    p_booking_date,
    p_start_at,
    p_end_at,
    p_duration_hours,
    p_buffer_minutes,
    COALESCE(p_selected_addons, '[]'::jsonb),
    p_coupon_code,
    p_base_amount,
    p_addons_amount,
    p_discount_amount,
    p_total_amount,
    p_advance_required,
    0,
    v_initial_status,
    p_payment_method,
    v_initial_payment_status,
    p_source,
    COALESCE(p_notes, ''),
    p_idempotency_key,
    p_created_by
  )
  RETURNING * INTO v_booking;

  -- Create initial payment record when UPI transaction reference is supplied
  IF p_payment_method = 'upi_manual' THEN
    v_payment_record_status := 'pending_verification';
    INSERT INTO public.payments (
      booking_id,
      provider,
      payment_type,
      amount,
      status,
      payment_reference,
      transaction_id,
      notes
    )
    VALUES (
      v_booking.id,
      'upi_manual',
      CASE WHEN p_advance_required > 0 THEN 'advance' ELSE 'full' END,
      CASE WHEN p_advance_required > 0 THEN p_advance_required ELSE p_total_amount END,
      v_payment_record_status,
      v_code,
      COALESCE(p_transaction_id, ''),
      'Customer submitted manual UPI payment reference; awaiting admin verification.'
    );
  END IF;

  -- Increment coupon usage if applied
  IF p_coupon_code IS NOT NULL AND p_coupon_code <> '' THEN
    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE upper(code) = upper(p_coupon_code)
      AND is_active = true;
  END IF;

  -- In-app notification for logged-in customer
  IF p_customer_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, booking_id, title, message, type)
    VALUES (
      p_customer_id,
      v_booking.id,
      'Booking Submitted (' || v_code || ')',
      'Your booking request for ' || to_char(p_booking_date, 'DD Mon YYYY') || ' has been recorded.',
      'booking_created'
    );
  END IF;

  RETURN v_booking;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'SLOT_CONFLICT: Another booking overlapped this time slot';
END;
$$;

-- 6. Enable Row Level Security (RLS) on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operating_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.celebration_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.package_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temporary_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read policies for catalog / availability / settings
CREATE POLICY "Public read active venues" ON public.venues FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Public read venue images" ON public.venue_images FOR SELECT USING (true);
CREATE POLICY "Public read operating hours" ON public.operating_hours FOR SELECT USING (true);
CREATE POLICY "Public read blocked slots" ON public.blocked_slots FOR SELECT USING (true);
CREATE POLICY "Public read active categories" ON public.celebration_categories FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Public read active packages" ON public.packages FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Public read active package services" ON public.package_services FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Public read published reviews" ON public.reviews FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "Public read business settings" ON public.business_settings FOR SELECT USING (true);

-- User self-access & Admin policies
CREATE POLICY "Users read own row or admin" ON public.users FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "Users update own profile fields" ON public.users FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Admins manage users" ON public.users FOR ALL USING (public.is_admin());

CREATE POLICY "Customer read/write own profile" ON public.customer_profiles FOR ALL USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "Admins manage admin profiles" ON public.admin_profiles FOR ALL USING (public.is_admin());

CREATE POLICY "Customers read own bookings or admin" ON public.bookings FOR SELECT USING (customer_id = auth.uid() OR public.is_admin());
CREATE POLICY "Admins manage all bookings" ON public.bookings FOR ALL USING (public.is_admin());

CREATE POLICY "Customers read own payments or admin" ON public.payments
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.bookings b WHERE b.id = payments.booking_id AND b.customer_id = auth.uid()
    )
  );
CREATE POLICY "Admins manage payments" ON public.payments FOR ALL USING (public.is_admin());

CREATE POLICY "Customers manage own notifications" ON public.notifications FOR ALL USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "Customers insert own reviews" ON public.reviews FOR INSERT WITH CHECK (customer_id = auth.uid() OR public.is_admin());

-- Admin-only full management on configuration/catalog tables
CREATE POLICY "Admins manage venues" ON public.venues FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage venue_images" ON public.venue_images FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage operating_hours" ON public.operating_hours FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage blocked_slots" ON public.blocked_slots FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage categories" ON public.celebration_categories FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage packages" ON public.packages FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage package_services" ON public.package_services FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage coupons" ON public.coupons FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage temp_reservations" ON public.temporary_reservations FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage business_settings" ON public.business_settings FOR ALL USING (public.is_admin());
CREATE POLICY "Admins read audit_logs" ON public.audit_logs FOR SELECT USING (public.is_admin());
