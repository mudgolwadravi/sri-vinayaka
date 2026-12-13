import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/guards";
import { getAdminOverviewData } from "@/lib/data/repository";

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const data = await getAdminOverviewData();
  return NextResponse.json(data);
}
