import { beforeEach, describe, expect, it } from "vitest";
import {
  adminCreateBlockedSlot,
  adminUpdateBookingStatus,
  adminVerifyOrRecordPayment,
  createBooking,
  createTemporaryHold,
  getAvailabilityForDate,
  resetMemoryStoreForTests,
  SlotConflictError,
  submitCustomerUpiReference,
} from "@/lib/data/repository";
import { evaluateSlotStatus } from "@/lib/booking/availability";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { TemporaryReservationRecord } from "@/types/database";

function getFutureDate(daysAhead = 14): string {
  const d = new Date(Date.now() + daysAhead * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}

describe("Booking engine & double-booking prevention", () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it("prevents overlapping bookings (10:00-12:00 vs 11:00-13:00)", async () => {
    const date = getFutureDate(10);

    const first = await createBooking({
      date,
      startTime: "10:00",
      durationHours: 2,
      guestCount: 25,
      customerName: "Guest A",
      customerEmail: "a@example.com",
      customerPhone: "+919800000001",
      selectedAddonIds: [],
      paymentMethod: "pay_at_venue",
      idempotencyKey: "idem-a-1",
      source: "online",
    });

    expect(first.booking.booking_code).toMatch(/^SVAC-/);

    await expect(
      createBooking({
        date,
        startTime: "11:00",
        durationHours: 2,
        guestCount: 20,
        customerName: "Guest B",
        customerEmail: "b@example.com",
        customerPhone: "+919800000002",
        selectedAddonIds: [],
        paymentMethod: "pay_at_venue",
        idempotencyKey: "idem-b-1",
        source: "online",
      })
    ).rejects.toThrow(SlotConflictError);
  });

  it("allows non-overlapping bookings respecting turnaround buffer", async () => {
    const date = getFutureDate(11);

    await createBooking({
      date,
      startTime: "10:00",
      durationHours: 2, // 10:00-12:00 + 30m buffer = 12:30
      guestCount: 20,
      customerName: "Morning Guest",
      customerEmail: "morning@example.com",
      customerPhone: "+919800000003",
      selectedAddonIds: [],
      paymentMethod: "pay_at_venue",
      idempotencyKey: "idem-morn",
      source: "online",
    });

    // 13:00-15:00 does not overlap 10:00-12:30
    const afternoon = await createBooking({
      date,
      startTime: "13:00",
      durationHours: 2,
      guestCount: 20,
      customerName: "Afternoon Guest",
      customerEmail: "afternoon@example.com",
      customerPhone: "+919800000004",
      selectedAddonIds: [],
      paymentMethod: "pay_at_venue",
      idempotencyKey: "idem-aft",
      source: "online",
    });

    expect(afternoon.booking.status).toBe("pending");
  });

  it("allows only ONE winner under simultaneous concurrent booking requests", async () => {
    const date = getFutureDate(12);

    const results = await Promise.allSettled([
      createBooking({
        date,
        startTime: "15:00",
        durationHours: 2,
        guestCount: 30,
        customerName: "Concurrent 1",
        customerEmail: "c1@example.com",
        customerPhone: "+919800000011",
        selectedAddonIds: [],
        paymentMethod: "pay_at_venue",
        idempotencyKey: "idem-conc-1",
        source: "online",
      }),
      createBooking({
        date,
        startTime: "16:00",
        durationHours: 2,
        guestCount: 30,
        customerName: "Concurrent 2",
        customerEmail: "c2@example.com",
        customerPhone: "+919800000012",
        selectedAddonIds: [],
        paymentMethod: "pay_at_venue",
        idempotencyKey: "idem-conc-2",
        source: "online",
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });

  it("supports idempotent retries with the same idempotencyKey", async () => {
    const date = getFutureDate(13);

    const first = await createBooking({
      date,
      startTime: "10:00",
      durationHours: 2,
      guestCount: 20,
      customerName: "Retry Guest",
      customerEmail: "retry@example.com",
      customerPhone: "+919800000005",
      selectedAddonIds: [],
      paymentMethod: "pay_at_venue",
      idempotencyKey: "idem-same-key",
      source: "online",
    });

    const second = await createBooking({
      date,
      startTime: "10:00",
      durationHours: 2,
      guestCount: 20,
      customerName: "Retry Guest",
      customerEmail: "retry@example.com",
      customerPhone: "+919800000005",
      selectedAddonIds: [],
      paymentMethod: "pay_at_venue",
      idempotencyKey: "idem-same-key",
      source: "online",
    });

    expect(second.booking.id).toBe(first.booking.id);
    expect(second.booking.booking_code).toBe(first.booking.booking_code);
  });

  it("ignores expired temporary reservations and blocks active holds from other sessions", async () => {
    const date = getFutureDate(14);

    const hold = await createTemporaryHold({
      date,
      startTime: "11:00",
      durationHours: 2,
      sessionToken: "session-guest-1",
    });
    expect(hold.status).toBe("active");

    // Another session sees the slot as reserved
    const availOther = await getAvailabilityForDate({
      date,
      durationHours: 2,
      sessionToken: "session-guest-2",
    });
    const slot11 = availOther.slots.find((s) => s.startTime === "11:00");
    expect(slot11?.status).toBe("reserved");

    // Simulate expired hold evaluation
    const expiredHold: TemporaryReservationRecord = {
      ...hold,
      expires_at: new Date(Date.now() - 60_000).toISOString(),
    };
    const evalExpired = evaluateSlotStatus({
      date,
      startTime: "11:00",
      durationHours: 2,
      bufferMinutes: 30,
      bookings: [],
      reservations: [expiredHold],
      blockedSlots: [],
      sessionToken: "session-guest-2",
    });
    expect(evalExpired.status).toBe("available");
  });

  it("keeps manual UPI payments pending_verification until admin verifies, and frees slot on cancellation", async () => {
    const date = getFutureDate(15);

    const created = await createBooking({
      date,
      startTime: "14:00",
      durationHours: 2,
      guestCount: 20,
      customerName: "UPI Guest",
      customerEmail: "upi@example.com",
      customerPhone: "+919800000009",
      selectedAddonIds: [],
      paymentMethod: "upi_manual",
      transactionId: "UTR1234567890",
      idempotencyKey: "idem-upi-1",
      source: "online",
    });

    // Never auto-verified upon customer submission
    expect(created.booking.payment_status).toBe("pending_verification");
    expect(created.booking.paid_amount).toBe(0);

    // Additional UPI ref submission stays pending_verification
    const submitted = await submitCustomerUpiReference({
      bookingId: created.booking.id,
      transactionId: "UTR9988776655",
    });
    expect(submitted.payment.status).toBe("pending_verification");

    // Admin verifies payment
    const verifiedBooking = await adminVerifyOrRecordPayment({
      bookingId: created.booking.id,
      paymentId: submitted.payment.id,
      amount: submitted.payment.amount,
      paymentType: "advance",
      provider: "upi_manual",
      action: "verify_existing",
    });
    expect(verifiedBooking.status).toBe("confirmed");
    expect(verifiedBooking.paid_amount).toBeGreaterThan(0);

    // Admin cancels booking -> slot becomes available again
    await adminUpdateBookingStatus({
      bookingId: created.booking.id,
      status: "cancelled",
      cancellationReason: "Customer requested cancel",
    });
    const availAfterCancel = await getAvailabilityForDate({ date, durationHours: 2 });
    expect(availAfterCancel.slots.find((s) => s.startTime === "14:00")?.status).toBe("available");

    // Admin blocks slot -> slot becomes blocked
    await adminCreateBlockedSlot({
      blockType: "time_interval",
      blockDate: date,
      startTime: "14:00",
      endTime: "16:00",
      reason: "Maintenance",
    });
    const availAfterBlock = await getAvailabilityForDate({ date, durationHours: 2 });
    expect(availAfterBlock.slots.find((s) => s.startTime === "14:00")?.status).toBe("blocked");
  });

  it("builds valid WhatsApp click-to-chat links", () => {
    const url = buildWhatsAppUrl("9876543210", "booking", {
      bookingCode: "SVAC-261220-ABC12",
      eventDate: "2026-12-20",
    });
    expect(url).toContain("https://wa.me/919876543210?text=");
    expect(url).toContain("SVAC-261220-ABC12");
  });
});
