import { z } from "zod";

export const createReservationSchema = z.object({
  venueId: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Invalid start time (HH:MM)"),
  durationHours: z.number().int().min(1).max(12),
  sessionToken: z.string().min(8).max(128),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export const createBookingSchema = z.object({
  venueId: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  packageId: z.string().uuid().nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Invalid start time (HH:MM)"),
  durationHours: z.number().int().min(1).max(12),
  guestCount: z.number().int().min(1).max(500),
  customerName: z.string().trim().min(2, "Full name is required").max(120),
  customerEmail: z.string().trim().email("Valid email address is required"),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{8,20}$/, "Valid phone number is required"),
  selectedAddonIds: z.array(z.string().uuid()).default([]),
  couponCode: z.string().trim().max(40).optional().nullable(),
  paymentMethod: z.enum(["pay_at_venue", "upi_manual", "admin_recorded"]),
  transactionId: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(1000).optional().default(""),
  sessionToken: z.string().min(8).max(128).optional().nullable(),
  idempotencyKey: z.string().min(8).max(128),
  source: z.enum(["online", "admin_manual"]).optional().default("online"),
});

export const submitUpiReferenceSchema = z.object({
  bookingId: z.string().uuid(),
  transactionId: z
    .string()
    .trim()
    .min(6, "Transaction reference must be at least 6 characters")
    .max(120),
  proofImageUrl: z.string().url().optional().or(z.literal("")),
  notes: z.string().trim().max(400).optional().default(""),
});

export const blockedSlotSchema = z.object({
  venueId: z.string().uuid().optional(),
  blockType: z.enum(["full_day", "time_interval", "holiday"]),
  blockDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  reason: z.string().trim().min(2).max(240),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.number().min(0),
});
