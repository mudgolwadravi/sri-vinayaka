export type UserRole = "customer" | "admin" | "super_admin";
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";
export type BookingSource = "online" | "admin_manual";
export type PaymentMethod = "pay_at_venue" | "upi_manual" | "admin_recorded" | "razorpay";
export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "partially_paid"
  | "paid"
  | "failed"
  | "refunded";
export type PaymentRecordStatus =
  | "pending"
  | "pending_verification"
  | "verified"
  | "failed"
  | "refunded";
export type BlockType = "full_day" | "time_interval" | "holiday";
export type ReservationStatus = "active" | "converted" | "expired" | "released";
export type DiscountType = "percentage" | "fixed";

export interface UserRecord {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface VenueRecord {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  capacity: number;
  area_sqft: number;
  base_hourly_rate: number;
  weekend_hourly_rate: number;
  facilities: string[];
  address: string;
  is_active: boolean;
}

export interface VenueImageRecord {
  id: string;
  venue_id: string;
  title: string;
  category: string;
  image_url: string;
  storage_path: string;
  alt_text: string;
  is_featured: boolean;
  display_order: number;
}

export interface OperatingHourRecord {
  id: string;
  venue_id: string;
  day_of_week: number; // 0 = Sunday .. 6 = Saturday
  is_open: boolean;
  open_time: string; // HH:MM:SS
  close_time: string; // HH:MM:SS
  special_hourly_rate: number | null;
}

export interface BlockedSlotRecord {
  id: string;
  venue_id: string;
  block_type: BlockType;
  block_date: string;
  start_at: string;
  end_at: string;
  reason: string;
  created_by: string | null;
  created_at: string;
}

export interface CelebrationCategoryRecord {
  id: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  ideal_guest_count: string;
  cover_image_url: string;
  display_order: number;
  is_active: boolean;
}

export interface PackageRecord {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  summary: string;
  description: string;
  base_price: number;
  duration_hours: number;
  max_guests: number;
  cover_image_url: string;
  highlights: string[];
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
}

export interface PackageServiceRecord {
  id: string;
  package_id: string | null;
  name: string;
  description: string;
  price: number;
  pricing_type: "flat" | "per_hour" | "per_guest";
  is_optional: boolean;
  is_active: boolean;
}

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  discount_type: DiscountType;
  discount_value: number;
  min_booking_amount: number;
  max_discount_amount: number | null;
  valid_from: string | null;
  valid_until: string | null;
  usage_limit: number | null;
  used_count: number;
  is_active: boolean;
}

export interface SelectedAddonItem {
  service_id: string;
  name: string;
  price: number;
  pricing_type: "flat" | "per_hour" | "per_guest";
  computed_amount: number;
}

export interface BookingRecord {
  id: string;
  booking_code: string;
  venue_id: string;
  customer_id: string | null;
  category_id: string | null;
  package_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  guest_count: number;
  booking_date: string;
  start_at: string;
  end_at: string;
  duration_hours: number;
  buffer_minutes: number;
  selected_addons: SelectedAddonItem[];
  coupon_code: string | null;
  base_amount: number;
  addons_amount: number;
  discount_amount: number;
  total_amount: number;
  advance_required: number;
  paid_amount: number;
  status: BookingStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  source: BookingSource;
  notes: string;
  idempotency_key: string | null;
  cancelled_at: string | null;
  cancellation_reason: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TemporaryReservationRecord {
  id: string;
  venue_id: string;
  session_token: string;
  customer_id: string | null;
  start_at: string;
  end_at: string;
  buffer_minutes: number;
  expires_at: string;
  status: ReservationStatus;
  idempotency_key: string | null;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  booking_id: string;
  provider: PaymentMethod;
  payment_type: "advance" | "full" | "balance";
  amount: number;
  currency: string;
  status: PaymentRecordStatus;
  upi_id_used: string;
  payment_reference: string;
  transaction_id: string;
  proof_image_url: string;
  verified_by: string | null;
  verified_at: string | null;
  notes: string;
  gateway_payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ReviewRecord {
  id: string;
  venue_id: string;
  booking_id: string | null;
  customer_id: string | null;
  author_name: string;
  occasion: string;
  rating: number;
  comment: string;
  is_published: boolean;
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string | null;
  booking_id: string | null;
  title: string;
  message: string;
  type: string;
  channel: string;
  is_read: boolean;
  created_at: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface BusinessSettingsRecord {
  id: number;
  business_name: string;
  logo_url: string;
  address: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  instagram_url: string;
  google_maps_url: string;
  default_hourly_rate: number;
  weekend_hourly_rate: number;
  min_duration_hours: number;
  max_duration_hours: number;
  slot_step_minutes: number;
  buffer_minutes: number;
  advance_payment_percentage: number;
  upi_id: string;
  upi_payee_name: string;
  allow_guest_booking: boolean;
  cancellation_policy: string;
  privacy_policy: string;
  terms_and_conditions: string;
  homepage_hero_title: string;
  homepage_hero_subtitle: string;
  homepage_about_excerpt: string;
  faqs: FaqItem[];
}

export interface AuditLogRecord {
  id: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
