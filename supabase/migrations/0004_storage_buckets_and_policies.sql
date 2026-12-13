-- ============================================================================
-- Migration 0004: Supabase Storage Buckets and Access Policies
-- Sri Vinayaka All Celebrations
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('venue-media', 'venue-media', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('payment-proofs', 'payment-proofs', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Public read for venue/gallery/package photography
DROP POLICY IF EXISTS "Public read venue-media" ON storage.objects;
CREATE POLICY "Public read venue-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'venue-media');

-- Admin upload/update/delete for venue-media
DROP POLICY IF EXISTS "Admin write venue-media" ON storage.objects;
CREATE POLICY "Admin write venue-media"
  ON storage.objects FOR ALL
  USING (bucket_id = 'venue-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'venue-media' AND public.is_admin());

-- Authenticated customers or admins can upload payment proofs; only owner or admin can view
DROP POLICY IF EXISTS "Customer upload payment-proofs" ON storage.objects;
CREATE POLICY "Customer upload payment-proofs"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'payment-proofs' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin or owner read payment-proofs" ON storage.objects;
CREATE POLICY "Admin or owner read payment-proofs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'payment-proofs' AND (public.is_admin() OR owner = auth.uid()));
