import { NextResponse } from "next/server";
import { createTemporaryHold, SlotConflictError } from "@/lib/data/repository";
import { createReservationSchema } from "@/lib/booking/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSessionContext } from "@/lib/auth/guards";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`reserve:${ip}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many reservation attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = createReservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reservation payload" },
        { status: 400 }
      );
    }

    const session = await getSessionContext();
    const hold = await createTemporaryHold({
      venueId: parsed.data.venueId,
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      durationHours: parsed.data.durationHours,
      sessionToken: parsed.data.sessionToken,
      customerId: session.mode === "supabase" ? session.userId : null,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    return NextResponse.json({ reservation: hold }, { status: 201 });
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create temporary hold" },
      { status: 500 }
    );
  }
}
