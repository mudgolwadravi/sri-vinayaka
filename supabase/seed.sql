-- ============================================================================
-- Generic Demonstration Seed Data
-- Note: Replace sample rates, contact details, UPI ID, and policies in /admin/settings.
-- ============================================================================

INSERT INTO public.business_settings (
  id,
  business_name,
  address,
  phone,
  whatsapp_number,
  email,
  instagram_url,
  default_hourly_rate,
  weekend_hourly_rate,
  min_duration_hours,
  max_duration_hours,
  slot_step_minutes,
  buffer_minutes,
  advance_payment_percentage,
  upi_id,
  upi_payee_name,
  allow_guest_booking,
  cancellation_policy,
  privacy_policy,
  terms_and_conditions,
  homepage_hero_title,
  homepage_hero_subtitle,
  homepage_about_excerpt,
  faqs
)
VALUES (
  1,
  'Sri Vinayaka All Celebrations',
  'Configure your venue street address in Admin Settings',
  '',
  '',
  '',
  'https://www.instagram.com/sri_vinayaka_all_celebrations_/',
  2000.00,
  2500.00,
  1,
  12,
  60,
  30,
  30.00,
  '',
  'Sri Vinayaka All Celebrations',
  true,
  'Configure your official cancellation and rescheduling terms inside Admin -> Settings.',
  'Configure your official privacy policy inside Admin -> Settings.',
  'Configure your venue terms and conditions inside Admin -> Settings.',
  'Private Celebrations, Crafted by the Hour',
  'An intimate, thoughtfully designed venue for birthdays, anniversaries, family milestones, private parties, and executive meetups.',
  'Sri Vinayaka All Celebrations offers flexible hourly venue bookings with customizable decor, acoustic comfort, and attentive hospitality.',
  '[
    {"question": "How do hourly bookings work?", "answer": "Choose your celebration type, date, starting time, and total hours needed. A turnaround buffer is reserved automatically between events."},
    {"question": "How do I pay for my reservation?", "answer": "You can choose Pay at Venue or Manual UPI during checkout. Once a UPI reference is submitted, our team verifies it and confirms your booking."},
    {"question": "Can I customize decorations or add extra hours?", "answer": "Yes. Select optional add-on services during checkout or reach out via WhatsApp for custom arrangements."}
  ]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.venues (
  id,
  name,
  slug,
  tagline,
  description,
  capacity,
  area_sqft,
  base_hourly_rate,
  weekend_hourly_rate,
  facilities,
  address,
  is_active
)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'Main Celebration Hall',
  'main-celebration-hall',
  'Versatile private event hall with flexible seating and ambient lighting',
  'Update this venue description, capacity, and included facilities in Admin -> Settings.',
  60,
  1800,
  2000.00,
  2500.00,
  '["Air-Conditioned Hall", "Flexible Seating Layout", "Ambient Lighting", "Audio System", "Cake & Gift Display Table", "Private Restrooms"]'::jsonb,
  'Configure venue address in Admin Settings',
  true
)
ON CONFLICT (id) DO NOTHING;

-- Operating hours (0 = Sunday ... 6 = Saturday)
INSERT INTO public.operating_hours (venue_id, day_of_week, is_open, open_time, close_time)
SELECT '11111111-1111-4111-8111-111111111111', d, true, '09:00:00'::time, '22:00:00'::time
FROM generate_series(0, 6) AS d
ON CONFLICT (venue_id, day_of_week) DO NOTHING;

-- Generic celebration categories
INSERT INTO public.celebration_categories (name, slug, summary, description, ideal_guest_count, cover_image_url, display_order)
VALUES
  ('Birthday Celebrations', 'birthday-celebrations', 'Private hourly setups for milestone birthdays and intimate cake-cutting gatherings.', 'Flexible layouts for kids, milestone adults, and surprise family birthday parties.', '10–50 guests', '/images/celebration-birthday-decor.jpg', 1),
  ('Anniversary Celebrations', 'anniversary-celebrations', 'Warm candlelit lounges and floral backdrops tailored for couples and families.', 'Celebrate silver, golden, or first anniversaries in complete privacy.', '2–40 guests', '/images/celebration-anniversary-lounge.jpg', 2),
  ('Family Gatherings', 'family-gatherings', 'Spacious seating for naming ceremonies, reunions, and traditional family get-togethers.', 'Round banquet arrangements and welcoming hospitality for multi-generational events.', '15–60 guests', '/images/celebration-family-gathering.jpg', 3),
  ('Friends Meetups', 'friends-meetups', 'Private space for college reunions, farewells, and weekend hangouts.', 'Music-ready private hall with lounge clusters and refreshment space.', '10–40 guests', '/images/venue-stage-interior.jpg', 4),
  ('Private Parties', 'private-parties', 'Curated evening celebrations, bridal showers, and milestone toasts.', 'Dedicated hourly exclusivity with customizable lighting and stage backdrop.', '15–50 guests', '/images/venue-hero-banquet.jpg', 5),
  ('Business Meetings', 'business-meetings', 'Focused offsites, team workshops, and executive presentations.', 'Clean boardroom or theatre seating with quiet acoustics and hospitality counter.', '8–45 guests', '/images/celebration-corporate-meetup.jpg', 6)
ON CONFLICT (slug) DO NOTHING;

-- Sample packages (editable in Admin)
INSERT INTO public.packages (name, slug, summary, description, base_price, duration_hours, max_guests, cover_image_url, highlights, is_featured, display_order)
VALUES
  ('Intimate Hourly Celebration (Sample)', 'intimate-hourly', 'Private hall booking with standard seating, lighting, and sound setup.', 'Sample package — adjust pricing, duration, and inclusions in Admin -> Content.', 4000.00, 2, 25, '/images/celebration-anniversary-lounge.jpg', '["2 Hours Exclusive Access", "Standard Seating & Tables", "Ambient Lighting & Audio", "30-Min Turnaround Support"]'::jsonb, true, 1),
  ('Signature Milestone Package (Sample)', 'signature-milestone', 'Extended 3-hour venue access with stage backdrop and dining table arrangement.', 'Sample package — adjust pricing, duration, and inclusions in Admin -> Content.', 7500.00, 3, 50, '/images/celebration-birthday-decor.jpg', '["3 Hours Exclusive Access", "Stage Floral/Balloon Frame", "Cake Pedestal & Gift Table", "Dedicated Hospitality Host"]'::jsonb, true, 2),
  ('Executive Meetup Half-Day (Sample)', 'executive-meetup', '4-hour private corporate session with presentation layout and coffee counter.', 'Sample package — adjust pricing, duration, and inclusions in Admin -> Content.', 8500.00, 4, 40, '/images/celebration-corporate-meetup.jpg', '["4 Hours Private Access", "Conference / Theatre Seating", "AV & Audio Readiness", "Tea & Coffee Counter Space"]'::jsonb, false, 3)
ON CONFLICT (slug) DO NOTHING;

-- Optional add-on services
INSERT INTO public.package_services (name, description, price, pricing_type, is_optional)
VALUES
  ('Custom Theme Balloon & Floral Arch (Sample)', 'Sample add-on service — update pricing in Admin.', 1500.00, 'flat', true),
  ('Additional Audio & Mic Kit (Sample)', 'Sample add-on service — update pricing in Admin.', 500.00, 'flat', true),
  ('Extended Cleaning & Refreshment Setup (Sample)', 'Sample add-on service — update pricing in Admin.', 750.00, 'flat', true)
ON CONFLICT DO NOTHING;

-- Sample gallery entries using local generated venue photography
INSERT INTO public.venue_images (venue_id, title, category, image_url, alt_text, is_featured, display_order)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Grand Celebration Hall', 'venue', '/images/venue-hero-banquet.jpg', 'Sri Vinayaka All Celebrations main banquet hall with floral arch and emerald seating', true, 1),
  ('11111111-1111-4111-8111-111111111111', 'Birthday Balloon & Cake Lounge', 'birthday', '/images/celebration-birthday-decor.jpg', 'Birthday celebration arch and cake table styling', true, 2),
  ('11111111-1111-4111-8111-111111111111', 'Candlelit Anniversary Setup', 'anniversary', '/images/celebration-anniversary-lounge.jpg', 'Private anniversary dining table with brass candles and floral centerpiece', true, 3),
  ('11111111-1111-4111-8111-111111111111', 'Family Banquet Arrangement', 'family', '/images/celebration-family-gathering.jpg', 'Round table banquet seating for family celebrations', true, 4),
  ('11111111-1111-4111-8111-111111111111', 'Executive Meeting Room', 'corporate', '/images/celebration-corporate-meetup.jpg', 'Business workshop conference table and coffee station', false, 5),
  ('11111111-1111-4111-8111-111111111111', 'Stage & Acoustic Gallery', 'venue', '/images/venue-stage-interior.jpg', 'Architectural stage backdrop with floral frame and wide floor space', false, 6);

-- Sample reviews
INSERT INTO public.reviews (venue_id, author_name, occasion, rating, comment, is_published)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Ananya & Karthik R.', 'Anniversary Dinner', 5, 'Calm, private, and spotless. Booking three hours online was effortless and the staff had the lighting ready before we arrived.', true),
  ('11111111-1111-4111-8111-111111111111', 'Prashanth M.', 'Family Milestone Birthday', 5, 'Ideal size for 40 relatives. Clear hourly pricing with no hidden charges and plenty of space for cake cutting and dinner.', true),
  ('11111111-1111-4111-8111-111111111111', 'Divya S.', 'Team Offsite Meetup', 5, 'Quiet acoustics, neat seating, and smooth coordination from enquiry through wrap-up.', true);

-- Sample coupon
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_booking_amount, is_active)
VALUES ('CELEBRATE10', 'Sample 10% celebration discount (edit or disable in Admin)', 'percentage', 10.00, 3000.00, true)
ON CONFLICT (code) DO NOTHING;
