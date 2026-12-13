import { NextResponse } from "next/server";
import { adminUpdateBookingStatus, getBookingById } from "@/lib/data/repository";
import { getSessionContext, verifySameOriginRequest } from "@/lib/auth/guards";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await getBookingById(id);
  if (!result.booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const { id } = await context.params;
  const session = await getSessionContext();
  const existing = await getBookingById(id);

  if (!existing.booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    action?: string;
    reason?: string;
    email?: string;
    bookingCode?: string;
  };

  const guestVerified =
    Boolean(body.email && body.bookingCode) &&
    existing.booking.customer_email.toLowerCase() === body.email!.trim().toLowerCase() &&
    existing.booking.booking_code.toUpperCase() === body.bookingCode!.trim().toUpperCase();

  const ownsBooking =
    session.isAdmin ||
    (session.userId && existing.booking.customer_id === session.userId) ||
    (session.email &&
      existing.booking.customer_email.toLowerCase() === session.email.toLowerCase()) ||
    guestVerified;

  if (!ownsBooking) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (body.action === "cancel") {
    const updated = await adminUpdateBookingStatus({
      bookingId: existing.booking.id,
      status: "cancelled",
      cancellationReason: body.reason || "Cancelled by customer",
      actorId: session.mode === "supabase" ? session.userId : null,
    });
    return NextResponse.json({ booking: updated });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
