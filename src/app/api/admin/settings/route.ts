import { NextResponse } from "next/server";
import { requireAdminSession, verifySameOriginRequest } from "@/lib/auth/guards";
import { adminUpdateSettings } from "@/lib/data/repository";
import type { BusinessSettingsRecord } from "@/types/database";

export async function PATCH(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const patch = (await request.json()) as Partial<BusinessSettingsRecord>;
    const updated = await adminUpdateSettings(patch);
    return NextResponse.json({ settings: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update settings" },
      { status: 400 }
    );
  }
}
