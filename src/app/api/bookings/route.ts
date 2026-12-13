import { NextResponse } from "next/server";
import {
  createBooking,
  getPublicCatalog,
  listCustomerBookings,
  SlotConflictError,
} from "@/lib/data/repository";
import { createBookingSchema } from "@/lib/booking/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSessionContext } from "@/lib/auth/guards";

export async function GET(request: Request) {
  const session = await getSessionContext();
  const { searchParams } = new URL(request.url);
  const lookupEmail = searchParams.get("email")?.trim();
  const lookupCode = searchParams.get("code")?.trim();

  if (session.authenticated) {
    const data = await listCustomerBookings({
      customerId: session.mode === "supabase" ? session.userId : null,
      email: session.email,
    });
    return NextResponse.json(data);
  }

  if (!lookupEmail || !lookupCode) {
    return NextResponse.json({ bookings: [], notifications: [] });
  }

  const data = await listCustomerBookings({
    customerId: null,
    email: lookupEmail,
  });
  const matched = data.bookings.filter(
    (b) => b.booking_code.toUpperCase() === lookupCode.toUpperCase()
  );

  return NextResponse.json({ bookings: matched, notifications: [] });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`booking:${ip}`, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many booking submissions. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking details" },
        { status: 400 }
      );
    }

    const session = await getSessionContext();
    const catalog = await getPublicCatalog();

    if (parsed.data.source === "admin_manual" && !session.isAdmin) {
      return NextResponse.json({ error: "Admin access required for manual bookings" }, { status: 403 });
    }

    if (
      parsed.data.source === "online" &&
      !catalog.settings.allow_guest_booking &&
      !session.authenticated
    ) {
      return NextResponse.json(
        { error: "Please sign in to submit a booking" },
        { status: 401 }
      );
    }

    const result = await createBooking({
      venueId: parsed.data.venueId,
      customerId: session.mode === "supabase" ? session.userId : null,
      categoryId: parsed.data.categoryId ?? null,
      packageId: parsed.data.packageId ?? null,
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      durationHours: parsed.data.durationHours,
      guestCount: parsed.data.guestCount,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone,
      selectedAddonIds: parsed.data.selectedAddonIds,
      couponCode: parsed.data.couponCode ?? null,
      paymentMethod: parsed.data.paymentMethod,
      transactionId: parsed.data.transactionId ?? null,
      notes: parsed.data.notes,
      sessionToken: parsed.data.sessionToken ?? null,
      idempotencyKey: parsed.data.idempotencyKey,
      source: parsed.data.source,
      createdBy: session.mode === "supabase" ? session.userId : null,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not complete booking" },
      { status: 500 }
    );
  }
}
