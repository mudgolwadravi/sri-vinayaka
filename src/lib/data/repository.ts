import crypto from "node:crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import {
  buildAvailabilityTimeline,
  computeEffectiveRange,
  intervalsOverlap,
  toVenueTimestamp,
  type AvailabilityResult,
} from "@/lib/booking/availability";
import { calculateBookingPricing } from "@/lib/booking/pricing";
import { getPaymentProvider } from "@/lib/payments/provider";
import type {
  BlockedSlotRecord,
  BookingRecord,
  BookingStatus,
  BusinessSettingsRecord,
  CelebrationCategoryRecord,
  CouponRecord,
  NotificationRecord,
  OperatingHourRecord,
  PackageRecord,
  PackageServiceRecord,
  PaymentMethod,
  PaymentRecord,
  ReviewRecord,
  TemporaryReservationRecord,
  UserRecord,
  VenueImageRecord,
  VenueRecord,
} from "@/types/database";
import {
  createInitialMemoryState,
  DEFAULT_VENUE_ID,
  type MemoryDatabaseState,
} from "./demo-seed";

declare global {
  var __svacMemoryStore: MemoryDatabaseState | undefined;
  var __svacMemoryLock: Promise<void> | undefined;
}

function getMemoryStore(): MemoryDatabaseState {
  if (!globalThis.__svacMemoryStore) {
    globalThis.__svacMemoryStore = createInitialMemoryState();
  }
  return globalThis.__svacMemoryStore;
}

/**
 * Serializes mutations in preview memory mode so simultaneous requests cannot race.
 */
async function withMemoryLock<T>(fn: (db: MemoryDatabaseState) => Promise<T> | T): Promise<T> {
  const prev = globalThis.__svacMemoryLock ?? Promise.resolve();
  let release!: () => void;
  globalThis.__svacMemoryLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn(getMemoryStore());
  } finally {
    release();
  }
}

export function resetMemoryStoreForTests(): void {
  globalThis.__svacMemoryStore = createInitialMemoryState();
}

export class SlotConflictError extends Error {
  constructor(
    message: string,
    public readonly code: "SLOT_CONFLICT" | "SLOT_BLOCKED" | "SLOT_HELD" = "SLOT_CONFLICT"
  ) {
    super(message);
    this.name = "SlotConflictError";
  }
}

export interface PublicCatalogData {
  settings: BusinessSettingsRecord;
  venue: VenueRecord;
  operatingHours: OperatingHourRecord[];
  categories: CelebrationCategoryRecord[];
  packages: PackageRecord[];
  packageServices: PackageServiceRecord[];
  images: VenueImageRecord[];
  reviews: ReviewRecord[];
}

export async function getPublicCatalog(): Promise<PublicCatalogData> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    const db = getMemoryStore();
    return {
      settings: db.settings,
      venue: db.venue,
      operatingHours: db.operatingHours,
      categories: db.categories.filter((c) => c.is_active).sort((a, b) => a.display_order - b.display_order),
      packages: db.packages.filter((p) => p.is_active).sort((a, b) => a.display_order - b.display_order),
      packageServices: db.packageServices.filter((s) => s.is_active),
      images: [...db.images].sort((a, b) => a.display_order - b.display_order),
      reviews: db.reviews.filter((r) => r.is_published),
    };
  }

  const [
    settingsRes,
    venueRes,
    hoursRes,
    categoriesRes,
    packagesRes,
    servicesRes,
    imagesRes,
    reviewsRes,
  ] = await Promise.all([
    admin.from("business_settings").select("*").eq("id", 1).maybeSingle(),
    admin.from("venues").select("*").eq("is_active", true).limit(1).maybeSingle(),
    admin.from("operating_hours").select("*").order("day_of_week"),
    admin.from("celebration_categories").select("*").eq("is_active", true).order("display_order"),
    admin.from("packages").select("*").eq("is_active", true).order("display_order"),
    admin.from("package_services").select("*").eq("is_active", true),
    admin.from("venue_images").select("*").order("display_order"),
    admin.from("reviews").select("*").eq("is_published", true).order("created_at", { ascending: false }),
  ]);

  const fallback = createInitialMemoryState();

  return {
    settings: (settingsRes.data as BusinessSettingsRecord | null) ?? fallback.settings,
    venue: (venueRes.data as VenueRecord | null) ?? fallback.venue,
    operatingHours: (hoursRes.data as OperatingHourRecord[] | null) ?? fallback.operatingHours,
    categories: (categoriesRes.data as CelebrationCategoryRecord[] | null) ?? fallback.categories,
    packages: (packagesRes.data as PackageRecord[] | null) ?? fallback.packages,
    packageServices: (servicesRes.data as PackageServiceRecord[] | null) ?? fallback.packageServices,
    images: (imagesRes.data as VenueImageRecord[] | null) ?? fallback.images,
    reviews: (reviewsRes.data as ReviewRecord[] | null) ?? fallback.reviews,
  };
}

export async function getAvailabilityForDate(params: {
  date: string;
  durationHours: number;
  sessionToken?: string | null;
}): Promise<AvailabilityResult> {
  const admin = createAdminSupabaseClient();
  const catalog = await getPublicCatalog();

  if (!admin) {
    return withMemoryLock((db) => {
      const now = new Date();
      for (const res of db.reservations) {
        if (res.status === "active" && new Date(res.expires_at) <= now) {
          res.status = "expired";
        }
      }
      return buildAvailabilityTimeline({
        date: params.date,
        durationHours: params.durationHours,
        settings: db.settings,
        operatingHours: db.operatingHours,
        bookings: db.bookings,
        reservations: db.reservations,
        blockedSlots: db.blockedSlots,
        sessionToken: params.sessionToken,
        now,
      });
    });
  }

  await admin.rpc("cleanup_expired_reservations");

  const dayStart = toVenueTimestamp(params.date, "00:00");
  const dayEnd = new Date(dayStart.getTime() + 36 * 3600 * 1000);

  const [bookingsRes, holdsRes, blockedRes] = await Promise.all([
    admin
      .from("bookings")
      .select("*")
      .eq("venue_id", catalog.venue.id)
      .in("status", ["pending", "confirmed"])
      .gte("end_at", dayStart.toISOString())
      .lte("start_at", dayEnd.toISOString()),
    admin
      .from("temporary_reservations")
      .select("*")
      .eq("venue_id", catalog.venue.id)
      .eq("status", "active")
      .gt("expires_at", new Date().toISOString()),
    admin
      .from("blocked_slots")
      .select("*")
      .eq("venue_id", catalog.venue.id)
      .gte("end_at", dayStart.toISOString())
      .lte("start_at", dayEnd.toISOString()),
  ]);

  return buildAvailabilityTimeline({
    date: params.date,
    durationHours: params.durationHours,
    settings: catalog.settings,
    operatingHours: catalog.operatingHours,
    bookings: (bookingsRes.data as BookingRecord[]) ?? [],
    reservations: (holdsRes.data as TemporaryReservationRecord[]) ?? [],
    blockedSlots: (blockedRes.data as BlockedSlotRecord[]) ?? [],
    sessionToken: params.sessionToken,
  });
}

export async function createTemporaryHold(params: {
  venueId?: string;
  date: string;
  startTime: string;
  durationHours: number;
  sessionToken: string;
  customerId?: string | null;
  idempotencyKey?: string;
}): Promise<TemporaryReservationRecord> {
  const catalog = await getPublicCatalog();
  const venueId = params.venueId || catalog.venue.id;
  const startAt = toVenueTimestamp(params.date, params.startTime);
  const endAt = new Date(startAt.getTime() + params.durationHours * 3600 * 1000);
  const bufferMinutes = catalog.settings.buffer_minutes;
  const admin = createAdminSupabaseClient();

  if (!admin) {
    return withMemoryLock((db) => {
      const now = new Date();
      if (params.idempotencyKey) {
        const existing = db.reservations.find((r) => r.idempotency_key === params.idempotencyKey);
        if (existing) return existing;
      }

      for (const r of db.reservations) {
        if (r.status === "active" && new Date(r.expires_at) <= now) {
          r.status = "expired";
        }
      }

      const reqEffective = computeEffectiveRange(startAt, endAt, bufferMinutes);

      if (startAt <= now) {
        throw new SlotConflictError("Cannot reserve a past time slot", "SLOT_BLOCKED");
      }

      for (const blk of db.blockedSlots) {
        if (blk.venue_id !== venueId) continue;
        if (
          intervalsOverlap(reqEffective, {
            startMs: new Date(blk.start_at).getTime(),
            endMs: new Date(blk.end_at).getTime(),
          })
        ) {
          throw new SlotConflictError("Selected time overlaps a blocked period", "SLOT_BLOCKED");
        }
      }

      for (const b of db.bookings) {
        if (b.venue_id !== venueId || (b.status !== "pending" && b.status !== "confirmed")) continue;
        if (
          intervalsOverlap(
            reqEffective,
            computeEffectiveRange(new Date(b.start_at), new Date(b.end_at), b.buffer_minutes)
          )
        ) {
          throw new SlotConflictError("Selected time overlaps an existing booking", "SLOT_CONFLICT");
        }
      }

      for (const r of db.reservations) {
        if (
          r.venue_id !== venueId ||
          r.status !== "active" ||
          new Date(r.expires_at) <= now ||
          r.session_token === params.sessionToken
        ) {
          continue;
        }
        if (
          intervalsOverlap(
            reqEffective,
            computeEffectiveRange(new Date(r.start_at), new Date(r.end_at), r.buffer_minutes)
          )
        ) {
          throw new SlotConflictError(
            "This slot was just held by another guest",
            "SLOT_HELD"
          );
        }
      }

      for (const r of db.reservations) {
        if (r.venue_id === venueId && r.session_token === params.sessionToken && r.status === "active") {
          r.status = "released";
        }
      }

      const created: TemporaryReservationRecord = {
        id: crypto.randomUUID(),
        venue_id: venueId,
        session_token: params.sessionToken,
        customer_id: params.customerId ?? null,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        buffer_minutes: bufferMinutes,
        expires_at: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
        status: "active",
        idempotency_key: params.idempotencyKey ?? null,
        created_at: now.toISOString(),
      };
      db.reservations.push(created);
      return created;
    });
  }

  const { data, error } = await admin.rpc("create_temporary_reservation", {
    p_venue_id: venueId,
    p_session_token: params.sessionToken,
    p_customer_id: params.customerId ?? null,
    p_start_at: startAt.toISOString(),
    p_end_at: endAt.toISOString(),
    p_buffer_minutes: bufferMinutes,
    p_idempotency_key: params.idempotencyKey ?? null,
  });

  if (error) {
    if (error.message.includes("SLOT_BLOCKED")) {
      throw new SlotConflictError(error.message, "SLOT_BLOCKED");
    }
    if (error.message.includes("SLOT_HELD")) {
      throw new SlotConflictError(error.message, "SLOT_HELD");
    }
    throw new SlotConflictError(error.message, "SLOT_CONFLICT");
  }

  return data as TemporaryReservationRecord;
}

export async function validateCouponCode(code: string): Promise<CouponRecord | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const admin = createAdminSupabaseClient();

  if (!admin) {
    const db = getMemoryStore();
    return db.coupons.find((c) => c.code.toUpperCase() === normalized) ?? null;
  }

  const { data } = await admin
    .from("coupons")
    .select("*")
    .ilike("code", normalized)
    .maybeSingle();
  return (data as CouponRecord | null) ?? null;
}

export async function createBooking(params: {
  venueId?: string;
  customerId?: string | null;
  categoryId?: string | null;
  packageId?: string | null;
  date: string;
  startTime: string;
  durationHours: number;
  guestCount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  selectedAddonIds: string[];
  couponCode?: string | null;
  paymentMethod: PaymentMethod;
  transactionId?: string | null;
  notes?: string;
  sessionToken?: string | null;
  idempotencyKey: string;
  source: "online" | "admin_manual";
  createdBy?: string | null;
}): Promise<{ booking: BookingRecord; paymentInstructions: string; upiDeepLink?: string }> {
  const catalog = await getPublicCatalog();
  const venue = catalog.venue;
  const venueId = params.venueId || venue.id;
  const startAt = toVenueTimestamp(params.date, params.startTime);
  const endAt = new Date(startAt.getTime() + params.durationHours * 3600 * 1000);
  const bufferMinutes = catalog.settings.buffer_minutes;

  const selectedPackage = params.packageId
    ? catalog.packages.find((p) => p.id === params.packageId) ?? null
    : null;
  const selectedAddons = catalog.packageServices.filter((s) =>
    params.selectedAddonIds.includes(s.id)
  );
  const coupon = params.couponCode ? await validateCouponCode(params.couponCode) : null;

  const dow = new Date(`${params.date}T00:00:00Z`).getUTCDay();
  const opHour = catalog.operatingHours.find((h) => h.day_of_week === dow) ?? null;

  const pricing = calculateBookingPricing({
    date: params.date,
    durationHours: params.durationHours,
    guestCount: params.guestCount,
    venue,
    settings: catalog.settings,
    operatingHour: opHour,
    selectedPackage,
    selectedAddons,
    coupon,
  });

  const admin = createAdminSupabaseClient();

  if (!admin) {
    const booking = await withMemoryLock((db) => {
      const now = new Date();
      const existing = db.bookings.find((b) => b.idempotency_key === params.idempotencyKey);
      if (existing) return existing;

      for (const r of db.reservations) {
        if (r.status === "active" && new Date(r.expires_at) <= now) {
          r.status = "expired";
        }
      }

      if (params.source === "online" && startAt <= now) {
        throw new SlotConflictError("Cannot book a past time slot", "SLOT_BLOCKED");
      }

      const reqEffective = computeEffectiveRange(startAt, endAt, bufferMinutes);

      for (const blk of db.blockedSlots) {
        if (blk.venue_id !== venueId) continue;
        if (
          intervalsOverlap(reqEffective, {
            startMs: new Date(blk.start_at).getTime(),
            endMs: new Date(blk.end_at).getTime(),
          })
        ) {
          throw new SlotConflictError("Selected time overlaps a blocked period", "SLOT_BLOCKED");
        }
      }

      for (const b of db.bookings) {
        if (b.venue_id !== venueId || (b.status !== "pending" && b.status !== "confirmed")) continue;
        if (
          intervalsOverlap(
            reqEffective,
            computeEffectiveRange(new Date(b.start_at), new Date(b.end_at), b.buffer_minutes)
          )
        ) {
          throw new SlotConflictError("Selected time overlaps an existing booking", "SLOT_CONFLICT");
        }
      }

      for (const r of db.reservations) {
        if (
          r.venue_id !== venueId ||
          r.status !== "active" ||
          new Date(r.expires_at) <= now ||
          (params.sessionToken && r.session_token === params.sessionToken)
        ) {
          continue;
        }
        if (
          intervalsOverlap(
            reqEffective,
            computeEffectiveRange(new Date(r.start_at), new Date(r.end_at), r.buffer_minutes)
          )
        ) {
          throw new SlotConflictError("Selected time is currently held by another guest", "SLOT_HELD");
        }
      }

      if (params.sessionToken) {
        for (const r of db.reservations) {
          if (r.venue_id === venueId && r.session_token === params.sessionToken && r.status === "active") {
            r.status = "converted";
          }
        }
      }

      const dateTag = params.date.replace(/-/g, "").slice(2);
      const code = `SVAC-${dateTag}-${crypto.randomBytes(3).toString("hex").toUpperCase().slice(0, 5)}`;

      const isAdminManual = params.source === "admin_manual";
      const isUpi = params.paymentMethod === "upi_manual";

      const created: BookingRecord = {
        id: crypto.randomUUID(),
        booking_code: code,
        venue_id: venueId,
        customer_id: params.customerId ?? null,
        category_id: params.categoryId ?? null,
        package_id: params.packageId ?? null,
        customer_name: params.customerName,
        customer_email: params.customerEmail,
        customer_phone: params.customerPhone,
        guest_count: params.guestCount,
        booking_date: params.date,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        duration_hours: params.durationHours,
        buffer_minutes: bufferMinutes,
        selected_addons: pricing.selectedAddonItems,
        coupon_code: pricing.couponApplied,
        base_amount: pricing.baseAmount,
        addons_amount: pricing.addonsAmount,
        discount_amount: pricing.discountAmount,
        total_amount: pricing.totalAmount,
        advance_required: pricing.advanceRequired,
        paid_amount: 0,
        status: isAdminManual ? "confirmed" : "pending",
        payment_method: params.paymentMethod,
        payment_status: isUpi ? "pending_verification" : "unpaid",
        source: params.source,
        notes: params.notes || "",
        idempotency_key: params.idempotencyKey,
        cancelled_at: null,
        cancellation_reason: "",
        created_by: params.createdBy ?? null,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      };

      db.bookings.unshift(created);

      if (isUpi) {
        db.payments.unshift({
          id: crypto.randomUUID(),
          booking_id: created.id,
          provider: "upi_manual",
          payment_type: pricing.advanceRequired > 0 ? "advance" : "full",
          amount: pricing.advanceRequired > 0 ? pricing.advanceRequired : pricing.totalAmount,
          currency: "INR",
          status: "pending_verification",
          upi_id_used: db.settings.upi_id,
          payment_reference: created.booking_code,
          transaction_id: params.transactionId || "",
          proof_image_url: "",
          verified_by: null,
          verified_at: null,
          notes: "Customer submitted UPI payment; awaiting admin verification.",
          gateway_payload: {},
          created_at: now.toISOString(),
          updated_at: now.toISOString(),
        });
      }

      if (pricing.couponApplied) {
        const c = db.coupons.find((item) => item.code === pricing.couponApplied);
        if (c) c.used_count += 1;
      }

      db.notifications.unshift({
        id: crypto.randomUUID(),
        user_id: params.customerId ?? null,
        booking_id: created.id,
        title: `Booking Submitted (${created.booking_code})`,
        message: `Your reservation for ${params.date} (${params.startTime}, ${params.durationHours}h) has been recorded.`,
        type: "booking_created",
        channel: "in_app",
        is_read: false,
        created_at: now.toISOString(),
      });

      return created;
    });

    const provider = getPaymentProvider(params.paymentMethod);
    const payInit = await provider.initiate({
      bookingCode: booking.booking_code,
      amount: booking.advance_required > 0 ? booking.advance_required : booking.total_amount,
      upiId: catalog.settings.upi_id,
      payeeName: catalog.settings.upi_payee_name,
      transactionId: params.transactionId || undefined,
    });

    return {
      booking,
      paymentInstructions: payInit.instructions,
      upiDeepLink: payInit.upiDeepLink,
    };
  }

  const { data, error } = await admin.rpc("create_booking_atomic", {
    p_venue_id: venueId,
    p_customer_id: params.customerId ?? null,
    p_category_id: params.categoryId ?? null,
    p_package_id: params.packageId ?? null,
    p_customer_name: params.customerName,
    p_customer_email: params.customerEmail,
    p_customer_phone: params.customerPhone,
    p_guest_count: params.guestCount,
    p_booking_date: params.date,
    p_start_at: startAt.toISOString(),
    p_end_at: endAt.toISOString(),
    p_duration_hours: params.durationHours,
    p_buffer_minutes: bufferMinutes,
    p_selected_addons: pricing.selectedAddonItems,
    p_coupon_code: pricing.couponApplied,
    p_base_amount: pricing.baseAmount,
    p_addons_amount: pricing.addonsAmount,
    p_discount_amount: pricing.discountAmount,
    p_total_amount: pricing.totalAmount,
    p_advance_required: pricing.advanceRequired,
    p_payment_method: params.paymentMethod,
    p_source: params.source,
    p_notes: params.notes || "",
    p_session_token: params.sessionToken ?? null,
    p_idempotency_key: params.idempotencyKey,
    p_transaction_id: params.transactionId ?? null,
    p_created_by: params.createdBy ?? null,
  });

  if (error) {
    if (error.message.includes("SLOT_BLOCKED")) {
      throw new SlotConflictError(error.message, "SLOT_BLOCKED");
    }
    if (error.message.includes("SLOT_HELD")) {
      throw new SlotConflictError(error.message, "SLOT_HELD");
    }
    throw new SlotConflictError(error.message, "SLOT_CONFLICT");
  }

  const booking = data as BookingRecord;
  const provider = getPaymentProvider(params.paymentMethod);
  const payInit = await provider.initiate({
    bookingCode: booking.booking_code,
    amount: booking.advance_required > 0 ? booking.advance_required : booking.total_amount,
    upiId: catalog.settings.upi_id,
    payeeName: catalog.settings.upi_payee_name,
    transactionId: params.transactionId || undefined,
  });

  return {
    booking,
    paymentInstructions: payInit.instructions,
    upiDeepLink: payInit.upiDeepLink,
  };
}

export async function getBookingById(idOrCode: string): Promise<{
  booking: BookingRecord | null;
  payments: PaymentRecord[];
}> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    const db = getMemoryStore();
    const booking =
      db.bookings.find((b) => b.id === idOrCode || b.booking_code === idOrCode) ?? null;
    const payments = booking ? db.payments.filter((p) => p.booking_id === booking.id) : [];
    return { booking, payments };
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrCode);
  const query = admin.from("bookings").select("*");
  const { data: bookingData } = await (isUuid
    ? query.eq("id", idOrCode).maybeSingle()
    : query.eq("booking_code", idOrCode).maybeSingle());

  const booking = (bookingData as BookingRecord | null) ?? null;
  if (!booking) return { booking: null, payments: [] };

  const { data: paymentsData } = await admin
    .from("payments")
    .select("*")
    .eq("booking_id", booking.id)
    .order("created_at", { ascending: false });

  return { booking, payments: (paymentsData as PaymentRecord[]) ?? [] };
}

export async function listCustomerBookings(params: {
  customerId?: string | null;
  email?: string | null;
}): Promise<{ bookings: BookingRecord[]; notifications: NotificationRecord[] }> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    const db = getMemoryStore();
    const bookings = db.bookings.filter((b) => {
      if (params.customerId && b.customer_id === params.customerId) return true;
      if (params.email && b.customer_email.toLowerCase() === params.email.toLowerCase()) return true;
      return false;
    });
    const notifications = db.notifications.filter(
      (n) => params.customerId && n.user_id === params.customerId
    );
    return { bookings, notifications };
  }

  if (!params.customerId && !params.email) {
    return { bookings: [], notifications: [] };
  }

  let bookingQuery = admin
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false });

  if (params.customerId && params.email) {
    bookingQuery = bookingQuery.or(
      `customer_id.eq.${params.customerId},customer_email.ilike.${params.email}`
    );
  } else if (params.customerId) {
    bookingQuery = bookingQuery.eq("customer_id", params.customerId);
  } else if (params.email) {
    bookingQuery = bookingQuery.ilike("customer_email", params.email);
  }

  const [{ data: bookingsData }, { data: notifData }] = await Promise.all([
    bookingQuery,
    params.customerId
      ? admin
          .from("notifications")
          .select("*")
          .eq("user_id", params.customerId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  return {
    bookings: (bookingsData as BookingRecord[]) ?? [],
    notifications: (notifData as NotificationRecord[]) ?? [],
  };
}

export async function submitCustomerUpiReference(params: {
  bookingId: string;
  transactionId: string;
  proofImageUrl?: string;
  notes?: string;
}): Promise<{ booking: BookingRecord; payment: PaymentRecord }> {
  const admin = createAdminSupabaseClient();
  const catalog = await getPublicCatalog();

  if (!admin) {
    return withMemoryLock((db) => {
      const booking = db.bookings.find((b) => b.id === params.bookingId);
      if (!booking) throw new Error("Booking not found");
      if (booking.status === "cancelled") {
        throw new Error("Cannot submit payment reference for a cancelled booking");
      }

      const amount =
        booking.advance_required > 0 ? booking.advance_required : booking.total_amount;
      const now = new Date().toISOString();

      const payment: PaymentRecord = {
        id: crypto.randomUUID(),
        booking_id: booking.id,
        provider: "upi_manual",
        payment_type: booking.advance_required > 0 ? "advance" : "full",
        amount,
        currency: "INR",
        status: "pending_verification",
        upi_id_used: db.settings.upi_id,
        payment_reference: booking.booking_code,
        transaction_id: params.transactionId,
        proof_image_url: params.proofImageUrl || "",
        verified_by: null,
        verified_at: null,
        notes: params.notes || "Customer submitted UPI transaction reference.",
        gateway_payload: {},
        created_at: now,
        updated_at: now,
      };
      db.payments.unshift(payment);
      booking.payment_method = "upi_manual";
      booking.payment_status = "pending_verification";
      booking.updated_at = now;
      return { booking, payment };
    });
  }

  const { data: existingBooking } = await admin
    .from("bookings")
    .select("*")
    .eq("id", params.bookingId)
    .single();
  if (!existingBooking) throw new Error("Booking not found");
  const booking = existingBooking as BookingRecord;
  if (booking.status === "cancelled") {
    throw new Error("Cannot submit payment reference for a cancelled booking");
  }

  const amount = booking.advance_required > 0 ? booking.advance_required : booking.total_amount;
  const { data: paymentData, error: pErr } = await admin
    .from("payments")
    .insert({
      booking_id: booking.id,
      provider: "upi_manual",
      payment_type: booking.advance_required > 0 ? "advance" : "full",
      amount,
      status: "pending_verification",
      upi_id_used: catalog.settings.upi_id,
      payment_reference: booking.booking_code,
      transaction_id: params.transactionId,
      proof_image_url: params.proofImageUrl || "",
      notes: params.notes || "Customer submitted UPI transaction reference.",
    })
    .select()
    .single();
  if (pErr) throw new Error(pErr.message);

  const { data: updatedBooking, error: bErr } = await admin
    .from("bookings")
    .update({
      payment_method: "upi_manual",
      payment_status: "pending_verification",
    })
    .eq("id", booking.id)
    .select()
    .single();
  if (bErr) throw new Error(bErr.message);

  return {
    booking: updatedBooking as BookingRecord,
    payment: paymentData as PaymentRecord,
  };
}

// ============================================================================
// Admin Repository Operations
// ============================================================================

export async function getAdminOverviewData() {
  const admin = createAdminSupabaseClient();
  const catalog = await getPublicCatalog();

  if (!admin) {
    const db = getMemoryStore();
    return {
      ...catalog,
      bookings: db.bookings,
      payments: db.payments,
      blockedSlots: db.blockedSlots,
      coupons: db.coupons,
      users: db.users,
    };
  }

  const [bookingsRes, paymentsRes, blockedRes, couponsRes, usersRes] = await Promise.all([
    admin.from("bookings").select("*").order("created_at", { ascending: false }),
    admin.from("payments").select("*").order("created_at", { ascending: false }),
    admin.from("blocked_slots").select("*").order("block_date", { ascending: true }),
    admin.from("coupons").select("*").order("created_at", { ascending: false }),
    admin.from("users").select("*").order("created_at", { ascending: false }),
  ]);

  return {
    ...catalog,
    bookings: (bookingsRes.data as BookingRecord[]) ?? [],
    payments: (paymentsRes.data as PaymentRecord[]) ?? [],
    blockedSlots: (blockedRes.data as BlockedSlotRecord[]) ?? [],
    coupons: (couponsRes.data as CouponRecord[]) ?? [],
    users: (usersRes.data as UserRecord[]) ?? [],
  };
}

export async function adminUpdateBookingStatus(params: {
  bookingId: string;
  status: BookingStatus;
  cancellationReason?: string;
  actorId?: string | null;
}) {
  const admin = createAdminSupabaseClient();
  const now = new Date().toISOString();

  if (!admin) {
    return withMemoryLock((db) => {
      const booking = db.bookings.find((b) => b.id === params.bookingId);
      if (!booking) throw new Error("Booking not found");
      booking.status = params.status;
      if (params.status === "cancelled") {
        booking.cancelled_at = now;
        booking.cancellation_reason = params.cancellationReason || "Cancelled by admin";
      }
      booking.updated_at = now;
      if (booking.customer_id) {
        db.notifications.unshift({
          id: crypto.randomUUID(),
          user_id: booking.customer_id,
          booking_id: booking.id,
          title: `Booking ${params.status.toUpperCase()} (${booking.booking_code})`,
          message: `Your booking status is now ${params.status}.`,
          type: "booking_status",
          channel: "in_app",
          is_read: false,
          created_at: now,
        });
      }
      return booking;
    });
  }

  const updatePayload: Record<string, unknown> = { status: params.status };
  if (params.status === "cancelled") {
    updatePayload.cancelled_at = now;
    updatePayload.cancellation_reason = params.cancellationReason || "Cancelled by admin";
  }

  const { data, error } = await admin
    .from("bookings")
    .update(updatePayload)
    .eq("id", params.bookingId)
    .select()
    .single();
  if (error) throw new Error(error.message);

  const booking = data as BookingRecord;
  if (booking.customer_id) {
    await admin.from("notifications").insert({
      user_id: booking.customer_id,
      booking_id: booking.id,
      title: `Booking ${params.status.toUpperCase()} (${booking.booking_code})`,
      message: `Your booking status is now ${params.status}.`,
      type: "booking_status",
    });
  }

  await admin.from("audit_logs").insert({
    actor_id: params.actorId ?? null,
    actor_role: "admin",
    action: `booking_status_${params.status}`,
    entity_type: "bookings",
    entity_id: booking.id,
    metadata: { cancellation_reason: params.cancellationReason ?? "" },
  });

  return booking;
}

export async function adminVerifyOrRecordPayment(params: {
  bookingId: string;
  paymentId?: string;
  amount: number;
  paymentType: "advance" | "full" | "balance";
  provider: PaymentMethod;
  transactionId?: string;
  action: "verify_existing" | "reject_existing" | "record_manual";
  actorId?: string | null;
}) {
  const admin = createAdminSupabaseClient();
  const now = new Date().toISOString();

  if (!admin) {
    return withMemoryLock((db) => {
      const booking = db.bookings.find((b) => b.id === params.bookingId);
      if (!booking) throw new Error("Booking not found");

      if (params.action === "verify_existing" && params.paymentId) {
        const pay = db.payments.find((p) => p.id === params.paymentId);
        if (!pay) throw new Error("Payment record not found");
        pay.status = "verified";
        pay.verified_by = params.actorId ?? null;
        pay.verified_at = now;
        pay.updated_at = now;
        booking.paid_amount = Math.round((booking.paid_amount + pay.amount) * 100) / 100;
      } else if (params.action === "reject_existing" && params.paymentId) {
        const pay = db.payments.find((p) => p.id === params.paymentId);
        if (!pay) throw new Error("Payment record not found");
        pay.status = "failed";
        pay.updated_at = now;
      } else {
        const pay: PaymentRecord = {
          id: crypto.randomUUID(),
          booking_id: booking.id,
          provider: params.provider,
          payment_type: params.paymentType,
          amount: params.amount,
          currency: "INR",
          status: "verified",
          upi_id_used: db.settings.upi_id,
          payment_reference: booking.booking_code,
          transaction_id: params.transactionId || "ADMIN-RECORDED",
          proof_image_url: "",
          verified_by: params.actorId ?? null,
          verified_at: now,
          notes: `Recorded by admin (${params.paymentType})`,
          gateway_payload: {},
          created_at: now,
          updated_at: now,
        };
        db.payments.unshift(pay);
        booking.paid_amount = Math.round((booking.paid_amount + params.amount) * 100) / 100;
      }

      if (booking.paid_amount >= booking.total_amount && booking.total_amount > 0) {
        booking.payment_status = "paid";
        booking.status = "confirmed";
      } else if (booking.paid_amount > 0) {
        booking.payment_status = "partially_paid";
        booking.status = "confirmed";
      } else if (params.action === "reject_existing") {
        booking.payment_status = "failed";
      }
      booking.updated_at = now;
      return booking;
    });
  }

  const { data: bookingRow } = await admin
    .from("bookings")
    .select("*")
    .eq("id", params.bookingId)
    .single();
  if (!bookingRow) throw new Error("Booking not found");
  const booking = bookingRow as BookingRecord;

  let newPaid = booking.paid_amount;

  if (params.action === "verify_existing" && params.paymentId) {
    const { data: payRow } = await admin
      .from("payments")
      .update({
        status: "verified",
        verified_by: params.actorId ?? null,
        verified_at: now,
      })
      .eq("id", params.paymentId)
      .select()
      .single();
    if (payRow) newPaid = Math.round((newPaid + Number((payRow as PaymentRecord).amount)) * 100) / 100;
  } else if (params.action === "reject_existing" && params.paymentId) {
    await admin.from("payments").update({ status: "failed" }).eq("id", params.paymentId);
  } else {
    await admin.from("payments").insert({
      booking_id: booking.id,
      provider: params.provider,
      payment_type: params.paymentType,
      amount: params.amount,
      status: "verified",
      payment_reference: booking.booking_code,
      transaction_id: params.transactionId || "ADMIN-RECORDED",
      verified_by: params.actorId ?? null,
      verified_at: now,
      notes: `Recorded by admin (${params.paymentType})`,
    });
    newPaid = Math.round((newPaid + params.amount) * 100) / 100;
  }

  const nextPaymentStatus =
    newPaid >= booking.total_amount && booking.total_amount > 0
      ? "paid"
      : newPaid > 0
      ? "partially_paid"
      : params.action === "reject_existing"
      ? "failed"
      : booking.payment_status;

  const { data: updatedBooking, error } = await admin
    .from("bookings")
    .update({
      paid_amount: newPaid,
      payment_status: nextPaymentStatus,
      status: newPaid > 0 ? "confirmed" : booking.status,
    })
    .eq("id", booking.id)
    .select()
    .single();
  if (error) throw new Error(error.message);

  return updatedBooking as BookingRecord;
}

export async function adminCreateBlockedSlot(params: {
  venueId?: string;
  blockType: "full_day" | "time_interval" | "holiday";
  blockDate: string;
  startTime?: string;
  endTime?: string;
  reason: string;
  actorId?: string | null;
}): Promise<BlockedSlotRecord> {
  const venueId = params.venueId || DEFAULT_VENUE_ID;
  const startAt =
    params.blockType === "time_interval" && params.startTime
      ? toVenueTimestamp(params.blockDate, params.startTime)
      : toVenueTimestamp(params.blockDate, "00:00");
  const endAt =
    params.blockType === "time_interval" && params.endTime
      ? toVenueTimestamp(params.blockDate, params.endTime)
      : toVenueTimestamp(params.blockDate, "23:59");

  if (endAt <= startAt) {
    throw new Error("Blocked slot end time must be after start time");
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      const created: BlockedSlotRecord = {
        id: crypto.randomUUID(),
        venue_id: venueId,
        block_type: params.blockType,
        block_date: params.blockDate,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        reason: params.reason,
        created_by: params.actorId ?? null,
        created_at: new Date().toISOString(),
      };
      db.blockedSlots.push(created);
      return created;
    });
  }

  const { data, error } = await admin
    .from("blocked_slots")
    .insert({
      venue_id: venueId,
      block_type: params.blockType,
      block_date: params.blockDate,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      reason: params.reason,
      created_by: params.actorId ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as BlockedSlotRecord;
}

export async function adminDeleteBlockedSlot(id: string) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      db.blockedSlots = db.blockedSlots.filter((b) => b.id !== id);
    });
  }
  const { error } = await admin.from("blocked_slots").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function adminUpdateSettings(patch: Partial<BusinessSettingsRecord>) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      db.settings = { ...db.settings, ...patch };
      if (typeof patch.default_hourly_rate === "number") {
        db.venue.base_hourly_rate = patch.default_hourly_rate;
      }
      if (typeof patch.weekend_hourly_rate === "number") {
        db.venue.weekend_hourly_rate = patch.weekend_hourly_rate;
      }
      if (typeof patch.address === "string") {
        db.venue.address = patch.address;
      }
      return db.settings;
    });
  }

  const { data, error } = await admin
    .from("business_settings")
    .update(patch)
    .eq("id", 1)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as BusinessSettingsRecord;
}

export async function adminSaveOperatingHours(hours: OperatingHourRecord[]) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      db.operatingHours = hours;
      return db.operatingHours;
    });
  }
  const { data, error } = await admin
    .from("operating_hours")
    .upsert(hours, { onConflict: "venue_id,day_of_week" })
    .select();
  if (error) throw new Error(error.message);
  return data as OperatingHourRecord[];
}

export async function adminUpsertCoupon(coupon: Omit<CouponRecord, "id" | "used_count"> & { id?: string }) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      if (coupon.id) {
        const idx = db.coupons.findIndex((c) => c.id === coupon.id);
        if (idx >= 0) {
          db.coupons[idx] = { ...db.coupons[idx], ...coupon, code: coupon.code.toUpperCase() };
          return db.coupons[idx];
        }
      }
      const created: CouponRecord = {
        ...coupon,
        id: crypto.randomUUID(),
        code: coupon.code.toUpperCase(),
        used_count: 0,
      };
      db.coupons.unshift(created);
      return created;
    });
  }

  const payload = { ...coupon, code: coupon.code.toUpperCase() };
  const { data, error } = await admin
    .from("coupons")
    .upsert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as CouponRecord;
}

export async function adminAddVenueImage(image: Omit<VenueImageRecord, "id">) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      const created: VenueImageRecord = { ...image, id: crypto.randomUUID() };
      db.images.push(created);
      return created;
    });
  }
  const { data, error } = await admin.from("venue_images").insert(image).select().single();
  if (error) throw new Error(error.message);
  return data as VenueImageRecord;
}

export async function adminDeleteVenueImage(id: string) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      db.images = db.images.filter((i) => i.id !== id);
    });
  }
  const { error } = await admin.from("venue_images").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function adminUpsertPackage(pkg: Omit<PackageRecord, "id"> & { id?: string }) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      if (pkg.id) {
        const idx = db.packages.findIndex((p) => p.id === pkg.id);
        if (idx >= 0) {
          db.packages[idx] = { ...db.packages[idx], ...pkg };
          return db.packages[idx];
        }
      }
      const created: PackageRecord = { ...pkg, id: crypto.randomUUID() };
      db.packages.push(created);
      return created;
    });
  }
  const { data, error } = await admin.from("packages").upsert(pkg).select().single();
  if (error) throw new Error(error.message);
  return data as PackageRecord;
}

export async function adminUpsertReview(rev: Omit<ReviewRecord, "id" | "created_at"> & { id?: string }) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return withMemoryLock((db) => {
      if (rev.id) {
        const idx = db.reviews.findIndex((r) => r.id === rev.id);
        if (idx >= 0) {
          db.reviews[idx] = { ...db.reviews[idx], ...rev };
          return db.reviews[idx];
        }
      }
      const created: ReviewRecord = {
        ...rev,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      db.reviews.unshift(created);
      return created;
    });
  }
  const { data, error } = await admin.from("reviews").upsert(rev).select().single();
  if (error) throw new Error(error.message);
  return data as ReviewRecord;
}

export function isLiveDatabaseConnected(): boolean {
  return isSupabaseAdminConfigured();
}
