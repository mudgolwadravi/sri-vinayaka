import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET() {
  const supabaseConfigured = isSupabaseConfigured();
  const supabaseAdminConfigured = isSupabaseAdminConfigured();

  return NextResponse.json({
    ok: true,
    service: "sri-vinayaka-all-celebrations",
    mode: supabaseAdminConfigured ? "supabase" : "preview_memory",
    supabaseConfigured,
    supabaseAdminConfigured,
    timestamp: new Date().toISOString(),
  });
}
