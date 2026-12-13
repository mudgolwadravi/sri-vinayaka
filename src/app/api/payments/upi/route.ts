import { NextResponse } from "next/server";
import { submitCustomerUpiReference } from "@/lib/data/repository";
import { submitUpiReferenceSchema } from "@/lib/booking/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOriginRequest } from "@/lib/auth/guards";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const ip = getClientIp(request);
  const rate = checkRateLimit(`upi:${ip}`, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = submitUpiReferenceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid transaction details" },
        { status: 400 }
      );
    }

    const result = await submitCustomerUpiReference({
      bookingId: parsed.data.bookingId,
      transactionId: parsed.data.transactionId,
      proofImageUrl: parsed.data.proofImageUrl,
      notes: parsed.data.notes,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record UPI reference" },
      { status: 400 }
    );
  }
}
