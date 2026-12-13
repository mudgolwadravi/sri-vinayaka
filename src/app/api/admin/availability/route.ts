import { NextResponse } from "next/server";
import { requireAdminSession, verifySameOriginRequest } from "@/lib/auth/guards";
import {
  adminCreateBlockedSlot,
  adminDeleteBlockedSlot,
  adminSaveOperatingHours,
} from "@/lib/data/repository";
import { blockedSlotSchema } from "@/lib/booking/validation";
import type { OperatingHourRecord } from "@/types/database";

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
    const parsed = blockedSlotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid blocked slot details" },
        { status: 400 }
      );
    }

    const created = await adminCreateBlockedSlot({
      ...parsed.data,
      actorId: session.mode === "supabase" ? session.userId : null,
    });
    return NextResponse.json({ blockedSlot: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to block slot" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing blocked slot id" }, { status: 400 });
  }

  await adminDeleteBlockedSlot(id);
  return NextResponse.json({ ok: true });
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
    const body = (await request.json()) as { operatingHours: OperatingHourRecord[] };
    const saved = await adminSaveOperatingHours(body.operatingHours);
    return NextResponse.json({ operatingHours: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save operating hours" },
      { status: 400 }
    );
  }
}
