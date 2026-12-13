import { NextResponse } from "next/server";
import { requireAdminSession, verifySameOriginRequest } from "@/lib/auth/guards";
import {
  adminUpdateBookingStatus,
  adminVerifyOrRecordPayment,
  createBooking,
  SlotConflictError,
} from "@/lib/data/repository";
import { createBookingSchema } from "@/lib/booking/validation";
import type { BookingStatus, PaymentMethod } from "@/types/database";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse({
      ...body,
      source: "admin_manual",
      idempotencyKey: body.idempotencyKey || `admin-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking input" },
        { status: 400 }
      );
    }

    const result = await createBooking({
      ...parsed.data,
      customerId: null,
      source: "admin_manual",
      createdBy: session.mode === "supabase" ? session.userId : null,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add manual booking" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      bookingId: string;
      status: BookingStatus;
      cancellationReason?: string;
    };

    const updated = await adminUpdateBookingStatus({
      bookingId: body.bookingId,
      status: body.status,
      cancellationReason: body.cancellationReason,
      actorId: session.mode === "supabase" ? session.userId : null,
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update booking" },
      { status: 400 }
    );
  }
}

export async function PUT(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      bookingId: string;
      paymentId?: string;
      amount: number;
      paymentType: "advance" | "full" | "balance";
      provider: PaymentMethod;
      transactionId?: string;
      action: "verify_existing" | "reject_existing" | "record_manual";
    };

    const booking = await adminVerifyOrRecordPayment({
      ...body,
      actorId: session.mode === "supabase" ? session.userId : null,
    });
    return NextResponse.json({ booking });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process payment action" },
      { status: 400 }
    );
  }
}
