import { NextResponse } from "next/server";
import { getAvailabilityForDate } from "@/lib/data/repository";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const durationRaw = searchParams.get("duration") || "2";
  const sessionToken = searchParams.get("sessionToken");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Valid date query parameter (YYYY-MM-DD) is required" },
      { status: 400 }
    );
  }

  const durationHours = Number(durationRaw);
  if (!Number.isInteger(durationHours) || durationHours < 1 || durationHours > 12) {
    return NextResponse.json(
      { error: "Duration must be between 1 and 12 hours" },
      { status: 400 }
    );
  }

  const availability = await getAvailabilityForDate({
    date,
    durationHours,
    sessionToken,
  });

  return NextResponse.json(availability);
}
